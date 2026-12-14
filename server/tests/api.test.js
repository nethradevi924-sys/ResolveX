import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import app from '../server.js';
import User from '../models/User.js';

let mongod;
let adminToken;
let techToken;
let employeeToken;
let otherEmployeeToken;
let techId;
let createdTicketId;

before(async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test_jwt_secret_resolvex';
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());

  await User.create([
    {
      name: 'Admin User',
      email: 'admin@test.com',
      password: 'password123',
      role: 'admin',
      department: 'IT Ops',
    },
    {
      name: 'Tech User',
      email: 'tech@test.com',
      password: 'password123',
      role: 'technician',
      department: 'IT Support',
      specialty: 'Network',
    },
    {
      name: 'Other Employee',
      email: 'other@test.com',
      password: 'password123',
      role: 'employee',
      department: 'Sales',
    },
  ]);

  const adminLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin@test.com', password: 'password123' });
  adminToken = adminLogin.body.token;

  const techLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'tech@test.com', password: 'password123' });
  techToken = techLogin.body.token;
  techId = techLogin.body.user._id;

  const otherLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'other@test.com', password: 'password123' });
  otherEmployeeToken = otherLogin.body.token;
});

after(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

describe('ResolveX API Integration Tests', () => {
  it('registers a new employee and prevents duplicate email registration', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice Employee',
      email: 'alice@test.com',
      password: 'password123',
      department: 'Engineering',
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.user.role, 'employee');
    assert.ok(res.body.token);
    employeeToken = res.body.token;

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Alice Clone',
      email: 'alice@test.com',
      password: 'password123',
    });
    assert.equal(dup.status, 409);
  });

  it('validates auth errors and login credentials', async () => {
    const badLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice@test.com', password: 'wrongpassword' });
    assert.equal(badLogin.status, 401);

    const noAuth = await request(app).get('/api/tickets');
    assert.equal(noAuth.status, 401);
  });

  it('creates a ticket with attachment and validates required fields', async () => {
    const invalid = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${employeeToken}`)
      .send({ title: 'Hi', description: 'short' });
    assert.equal(invalid.status, 400);

    const res = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${employeeToken}`)
      .field('title', 'VPN keeps disconnecting on MacBook')
      .field('description', 'Every 10 minutes the corporate VPN drops with timeout error 619.')
      .field('category', 'Network')
      .field('priority', 'High')
      .attach('attachments', Buffer.from('diagnostic log sample'), 'vpn-log.txt');

    assert.equal(res.status, 201);
    assert.match(res.body.ticket.ticketNumber, /^RX-\d+$/);
    assert.equal(res.body.ticket.attachments.length, 1);
    assert.equal(res.body.ticket.status, 'Open');
    createdTicketId = res.body.ticket._id;
  });

  it('enforces edit and delete permissions across roles', async () => {
    // Another employee cannot view or edit Alice's ticket
    const otherGet = await request(app)
      .get(`/api/tickets/${createdTicketId}`)
      .set('Authorization', `Bearer ${otherEmployeeToken}`);
    assert.equal(otherGet.status, 403);

    // Owner employee can edit while status is Open
    const ownerEdit = await request(app)
      .patch(`/api/tickets/${createdTicketId}`)
      .set('Authorization', `Bearer ${employeeToken}`)
      .send({ priority: 'Critical' });
    assert.equal(ownerEdit.status, 200);
    assert.equal(ownerEdit.body.ticket.priority, 'Critical');

    // Technician cannot delete a ticket
    const techDel = await request(app)
      .delete(`/api/tickets/${createdTicketId}`)
      .set('Authorization', `Bearer ${techToken}`);
    assert.equal(techDel.status, 403);
  });

  it('allows admin to assign technician and technician to accept & resolve with notes', async () => {
    // Employee cannot assign
    const empAssign = await request(app)
      .patch(`/api/tickets/${createdTicketId}/assign`)
      .set('Authorization', `Bearer ${employeeToken}`)
      .send({ technicianId: techId });
    assert.equal(empAssign.status, 403);

    // Admin assigns technician
    const adminAssign = await request(app)
      .patch(`/api/tickets/${createdTicketId}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ technicianId: techId });
    assert.equal(adminAssign.status, 200);
    assert.equal(adminAssign.body.ticket.assignedTo._id, techId);

    // Technician accepts ticket -> status becomes In Progress
    const accept = await request(app)
      .patch(`/api/tickets/${createdTicketId}/accept`)
      .set('Authorization', `Bearer ${techToken}`);
    assert.equal(accept.status, 200);
    assert.equal(accept.body.ticket.status, 'In Progress');

    // Employee can no longer edit or delete once In Progress
    const empEditBlocked = await request(app)
      .patch(`/api/tickets/${createdTicketId}`)
      .set('Authorization', `Bearer ${employeeToken}`)
      .send({ title: 'Edited after in progress' });
    assert.equal(empEditBlocked.status, 403);

    const empDelBlocked = await request(app)
      .delete(`/api/tickets/${createdTicketId}`)
      .set('Authorization', `Bearer ${employeeToken}`);
    assert.equal(empDelBlocked.status, 403);

    // Resolving without notes returns 400
    const resolveNoNotes = await request(app)
      .patch(`/api/tickets/${createdTicketId}/status`)
      .set('Authorization', `Bearer ${techToken}`)
      .send({ status: 'Resolved' });
    assert.equal(resolveNoNotes.status, 400);

    // Resolving with notes succeeds
    const resolveOk = await request(app)
      .patch(`/api/tickets/${createdTicketId}/status`)
      .set('Authorization', `Bearer ${techToken}`)
      .send({
        status: 'Resolved',
        resolutionNotes: 'Reset IPSec profile and updated split-tunnel DNS settings.',
      });
    assert.equal(resolveOk.status, 200);
    assert.equal(resolveOk.body.ticket.status, 'Resolved');
    assert.ok(resolveOk.body.ticket.resolvedAt);
  });

  it('supports ticket comments, search, filters, and analytics', async () => {
    const commentRes = await request(app)
      .post(`/api/tickets/${createdTicketId}/comments`)
      .set('Authorization', `Bearer ${employeeToken}`)
      .send({ message: 'Verified VPN is stable now, thank you!' });
    assert.equal(commentRes.status, 201);
    assert.equal(commentRes.body.ticket.comments.length, 1);

    const searchRes = await request(app)
      .get('/api/tickets?search=MacBook&status=Resolved&priority=Critical')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.tickets.length, 1);

    const analyticsRes = await request(app)
      .get('/api/analytics/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(analyticsRes.status, 200);
    assert.equal(analyticsRes.body.summary.total, 1);
    assert.equal(analyticsRes.body.summary.resolved, 1);
    assert.ok(analyticsRes.body.technicianPerformance.length >= 1);

    const notificationsRes = await request(app)
      .get('/api/analytics/notifications')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(notificationsRes.status, 200);
    assert.ok(notificationsRes.body.notifications.length >= 3);
  });

  it('allows employee to delete own Open ticket and admin to manage users', async () => {
    const openTicket = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${employeeToken}`)
      .send({
        title: 'Accidental duplicate printer request',
        description: 'Created by mistake, please remove this open request.',
        category: 'Hardware',
        priority: 'Low',
      });
    assert.equal(openTicket.status, 201);

    const del = await request(app)
      .delete(`/api/tickets/${openTicket.body.ticket._id}`)
      .set('Authorization', `Bearer ${employeeToken}`);
    assert.equal(del.status, 200);

    const techList = await request(app)
      .get('/api/users/technicians')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(techList.status, 200);
    assert.equal(techList.body.technicians.length, 1);
  });
});
