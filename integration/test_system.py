"""Black-box integration tests against real HTTP APIs, PostgreSQL, Kafka and Redis."""
import json
import subprocess
import time
import unittest
import uuid
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from http.client import RemoteDisconnected

ACCOUNT = 'http://127.0.0.1:19000/api/account/user'
AUTH = 'http://127.0.0.1:19001/api/auth'
TRANSACTION = 'http://127.0.0.1:19002/api/transaction'
PASSWORD = 'TestPassword123'


def request(method, url, data=None, expected=(200,)):
    body = None if data is None else json.dumps(data).encode()
    req = Request(url, data=body, method=method,
                  headers={'Content-Type': 'application/json'})
    try:
        with urlopen(req, timeout=10) as response:
            status, raw = response.status, response.read()
    except HTTPError as exc:
        status, raw = exc.code, exc.read()
    if status not in expected:
        raise AssertionError(f'{method} {url}: expected {expected}, got {status}: {raw[:500]!r}')
    return status, json.loads(raw) if raw else None


def wait_for(description, check, timeout=180):
    deadline = time.monotonic() + timeout
    last = None

    print(f'Waiting for: {description}', flush=True)

    while time.monotonic() < deadline:
        try:
            last = check()

            if last:
                print(f'OK: {description}', flush=True)
                return last

        except (
            URLError,
            TimeoutError,
            ConnectionError,
            RemoteDisconnected,
            AssertionError,
        ) as exc:
            last = str(exc)
            print(f'Waiting: {last}', flush=True)

        time.sleep(2)

    raise AssertionError(
        f'Timeout: {description}; last result: {last}'
    )

def items(data):
    return data if isinstance(data, list) else data['items']


def balance(user_id):
    _, data = request('GET', f'{ACCOUNT}/{user_id}')
    return int(data['balance'])


def make_user(login, phone):
    payload = {'login': login, 'password': PASSWORD, 'phone': phone,
               'firstName': 'Test', 'lastName': 'Integration', 'middleName': 'CI'}
    # The earlier local registration used digits only; support a leading + if required.
    status, data = request('POST', ACCOUNT, payload, expected=(200, 201, 400))
    if status == 400:
        payload['phone'] = '+' + phone
        _, data = request('POST', ACCOUNT, payload, expected=(200, 201))
    if isinstance(data, dict) and data.get('userId'):
        return data['userId']
    _, data = request('GET', ACCOUNT)
    return next(u['userId'] for u in items(data) if u['login'] == login)


def login(login_name):
    payload = {'login': login_name, 'password': PASSWORD}
    # Both route spellings occurred in the educational project's earlier versions.
    status, data = request('POST', AUTH + '/login', payload, expected=(200, 201, 404))
    if status == 404:
        _, data = request('POST', AUTH + '/sign-in', payload, expected=(200, 201))
    return data


def cache_exists(login_name):
    result = subprocess.run(['docker', 'compose', '-f', 'integration/compose.yaml',
                             'exec', '-T', 'redis', 'redis-cli', 'EXISTS', login_name],
                            capture_output=True, text=True, check=True, timeout=20)
    return result.stdout.strip() == '1'


def operation(user_id, amount, kind, expected_status, recipient=None):
    payload = {'userId': user_id, 'amount': str(amount), 'transactionType': kind}
    if recipient is not None:
        payload['recipient'] = recipient
    _, data = request('POST', TRANSACTION, payload, expected=(201,))
    op = data['operationId']
    expected_count = 2 if kind == 'TRANSFER' else 1
    assert len(data['items']) == expected_count, data
    def completed():
        _, result = request('GET', TRANSACTION + '?' + urlencode({'operationId': op}))
        rows = [r for r in items(result) if r['operationId'] == op]
        if len(rows) != expected_count or any(r['status'] == 'IN_PROGRESS' for r in rows):
            return False
        return rows
    rows = wait_for(f'operation {op} to finish via Kafka', completed)
    actual = [r['status'] for r in rows]
    if actual != [expected_status] * expected_count:
        raise AssertionError(f'{op}: statuses {actual}, expected {expected_status}')
    if kind == 'TRANSFER':
        assert len({r['id'] for r in rows}) == 2
        assert sorted(int(r['amount']) for r in rows) == [-amount, amount]
    print(f'{kind}: {op} -> {expected_status}', flush=True)
    return rows


class MicroservicesIntegration(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        wait_for('Account HTTP readiness', lambda: request('GET', ACCOUNT)[0] == 200)
        wait_for('Transaction HTTP readiness', lambda: request('GET', TRANSACTION)[0] == 200)
        # Auth Swagger is a readiness check; login itself is tested separately.
        wait_for('Auth HTTP readiness', lambda: request('GET', AUTH + '/docs-json')[0] == 200)
        cls.sender = make_user('ci_sender', '79001234561')
        cls.recipient = make_user('ci_recipient', '79001234562')

    def test_01_account_creates_users(self):
        self.assertNotEqual(self.sender, self.recipient)
        self.assertEqual(balance(self.sender), 0)
        self.assertEqual(balance(self.recipient), 0)

    def test_02_auth_login(self):
        tokens = login('ci_sender')
        self.assertTrue(tokens.get('access') or tokens.get('accessToken'))
        self.assertTrue(tokens.get('refresh') or tokens.get('refreshToken'))

    def test_03_auth_repeat_and_redis_cache(self):
        self.assertTrue(cache_exists('ci_sender'), 'Login must populate Redis cache')
        tokens = login('ci_sender')
        self.assertTrue(tokens.get('access') or tokens.get('accessToken'))
        self.assertTrue(cache_exists('ci_sender'))

    def test_04_deposit_through_kafka(self):
        operation(self.sender, 100000, 'DEPOSIT', 'COMPLETED')
        self.assertEqual(balance(self.sender), 100000)

    def test_05_withdrawal(self):
        operation(self.sender, 20000, 'WITHDRAWL', 'COMPLETED')
        self.assertEqual(balance(self.sender), 80000)

    def test_06_transfer(self):
        operation(self.sender, 30000, 'TRANSFER', 'COMPLETED', self.recipient)
        self.assertEqual(balance(self.sender), 50000)
        self.assertEqual(balance(self.recipient), 30000)

    def test_07_insufficient_funds(self):
        operation(self.sender, 1000000, 'WITHDRAWL', 'FAILED')
        self.assertEqual(balance(self.sender), 50000)
        self.assertEqual(balance(self.recipient), 30000)

    def test_08_transfer_rollback(self):
        operation(self.sender, 10000, 'TRANSFER', 'FAILED', str(uuid.uuid4()))
        self.assertEqual(balance(self.sender), 50000)
        self.assertEqual(balance(self.recipient), 30000)


if __name__ == '__main__':
    unittest.main(verbosity=2)
