import assert from 'node:assert/strict';
import test from 'node:test';
import { randomUUID } from 'node:crypto';
import { loadTS } from './support/load-ts.mjs';

const { submitComplaint, staffComplaintAction } = loadTS('../backend-supabase/functions/_shared/customer-complaints.ts');
const customer = { id: randomUUID(), first_name: 'QA', last_name: 'Customer', phone_e164: '+9647701234567' };
const agent = { id: randomUUID(), label: 'QA agent', role: 'Call Center Agent' };
const submission = () => ({ requestId: randomUUID(), category: 'delivery-delay', details: 'An example complaint description' });
const response = (rows) => new Response(JSON.stringify(rows));
const findOrder = async (number) => ({ orderNo: number, branch: 'QA' });

test('complaint retries return the original reference and the server derives customer and order metadata', async () => {
  const request = { ...submission(), orderNo: '12', contactPhone: 'untrusted phone', branch: 'untrusted branch' };
  let stored;
  const rest = async (url, options) => {
    if (options?.method === 'POST') {
      assert.match(url, /on_conflict=customer_id,request_id/);
      assert.match(options.headers.Prefer, /ignore-duplicates/);
      stored = JSON.parse(options.body);
    }
    return response(stored ? [{ reference_no: 42 }] : []);
  };
  assert.deepEqual(await submitComplaint(rest, customer, request, findOrder), { reference: 'CP-42' });
  assert.equal(stored.contact_phone, customer.phone_e164);
  assert.equal(stored.branch, 'QA');
  assert.deepEqual(await submitComplaint(rest, customer, request, async () => assert.fail('Replay queried order')), { reference: 'CP-42' });
});

test('foreign orders and non-photo attachments never reach the insert', async () => {
  const rest = async (_url, options) => {
    assert.equal(options?.method, undefined);
    return response([]);
  };
  await assert.rejects(submitComplaint(rest, customer, { ...submission(), orderNo: '12' }, async () => {
    throw new Error('Order not found');
  }), { status: 404 });
  await assert.rejects(submitComplaint(rest, customer, {
    ...submission(), photo: { type: 'image/png', data: Buffer.from('<html>not a photo</html>').toString('base64') },
  }, findOrder), { status: 400 });
});

test('only an agent or admin can view complaints, and claims and resolution filter the prior state', async () => {
  const complaintId = randomUUID();
  await assert.rejects(staffComplaintAction(async () => assert.fail('Unauthorized read'), 'complaints-photo', { id: complaintId }, {
    ...agent, role: 'Branch Manager',
  }), { status: 403 });
  const claim = async (url, options) => {
    assert.match(url, /status=eq.new/);
    assert.equal(options.method, 'PATCH');
    return response([{ status: 'in_progress' }]);
  };
  assert.deepEqual(await staffComplaintAction(claim, 'complaints-claim', { id: complaintId }, agent), { status: 'in_progress' });
  const resolve = async (url) => {
    assert.ok(url.includes('status=eq.in_progress&claimed_by=eq.' + agent.id));
    return response([{ status: 'resolved' }]);
  };
  assert.deepEqual(await staffComplaintAction(resolve, 'complaints-resolve', { id: complaintId }, agent), { status: 'resolved' });
});
