import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCitationAssessment,
  computeStatutoryAppealBond,
  createCitizenTrackingId,
  createTrackingId,
  filterMapIssues,
  generateDemoTotp,
  generateVerificationSeal,
  routeCitizenIssue,
  validateAppointmentDraft,
  validateCitationAppeal,
  validateCitizenRegistration,
  validateEmergencyReport,
  validateRecordRequest,
  verifyMfaCode,
} from './civicLogic';
import { INITIAL_REPORTED_ISSUES } from '../data/civicData';

test('generateDemoTotp produces deterministic 6-digit code and verifyMfaCode validates strictly', () => {
  const { code, secondsRemaining } = generateDemoTotp(1766592000000);
  assert.match(code, /^\d{6}$/);
  assert.ok(secondsRemaining >= 1 && secondsRemaining <= 30);
  assert.equal(verifyMfaCode(code, code), true);
  assert.equal(verifyMfaCode(` ${code.slice(0, 3)} ${code.slice(3)} `, code), true);
  assert.equal(verifyMfaCode('000000', code === '000000' ? '111111' : code), false);
  assert.equal(verifyMfaCode('12345', code), false);
  assert.equal(verifyMfaCode('', code), false);
});

test('routeCitizenIssue routes non-emergency issues to the correct department and flags emergencies', () => {
  const waterRoute = routeCitizenIssue('There is a broken water pipe flooding the sidewalk', 'Sector 02');
  assert.equal(waterRoute.department, 'Trustable Water Initiative');
  assert.equal(waterRoute.requiresEmergencyEscalation, false);

  const noiseRoute = routeCitizenIssue('Loud late night noise dispute near our apartment', 'Sector 09');
  assert.equal(noiseRoute.department, 'RMCPD Municipal Division (811)');
  assert.equal(noiseRoute.priority, 'Standard (811)');

  const transitRoute = routeCitizenIssue('Two streetlights are out and a pothole opened on the highway ramp', 'Sector 05');
  assert.equal(transitRoute.department, 'Department of Transit & Highways');

  const emergencyRoute = routeCitizenIssue('Someone has a weapon and there is a fire outside the lobby', 'Sector 01');
  assert.equal(emergencyRoute.requiresEmergencyEscalation, true);
  assert.equal(emergencyRoute.priority, 'Emergency (911)');
});

test('validateEmergencyReport enforces required inputs and rejects empty fields', () => {
  const invalid = validateEmergencyReport({
    category: '',
    priority: 'Emergency (911)',
    sectorId: '',
    location: 'ab',
    description: 'short',
    reporterName: 'Test',
  });
  assert.ok(invalid.category);
  assert.ok(invalid.sectorId);
  assert.ok(invalid.location);
  assert.ok(invalid.description);

  const valid = validateEmergencyReport({
    category: 'Structural Hazard',
    priority: 'Emergency (911)',
    sectorId: 'sector-04',
    location: 'Lot 44-B North Entrance',
    description: 'Concrete retaining wall cracked and blocking pedestrian ramp.',
    reporterName: 'Michael Sweet',
  });
  assert.deepEqual(valid, {});
});

test('validateRecordRequest enforces tracking ID format and purpose', () => {
  const invalid = validateRecordRequest({
    recordId: '',
    requesterName: 'A',
    citizenTrackingId: '12',
    deliveryMethod: 'Encrypted Portal Download',
    purpose: 'hi',
  });
  assert.ok(invalid.recordId);
  assert.ok(invalid.requesterName);
  assert.ok(invalid.citizenTrackingId);
  assert.ok(invalid.purpose);

  const valid = validateRecordRequest({
    recordId: 'rec-water-report',
    requesterName: 'Michael Sweet',
    citizenTrackingId: 'CIT-902-4418',
    deliveryMethod: 'Encrypted Portal Download',
    purpose: 'Sector 02 residential water compliance review',
  });
  assert.deepEqual(valid, {});
});

test('calculateCitationAssessment matches canonical Case #187-7CSI-902-8874 ($785,742.50 TMD)', () => {
  const result = calculateCitationAssessment({
    baseFineTmd: 571000,
    sectorMultiplier: 1.35,
    includeGhostTax: true,
    spectatorCount: 4,
    medicBulletRounds: 1,
    isOverdue: false,
    includeAppealBond: false,
  });
  assert.equal(result.sectorAdjustedBase, 770850);
  assert.equal(result.ghostTax, 14250);
  assert.equal(result.spectatorTax, 600);
  assert.equal(result.medicBilling, 42.5);
  assert.equal(result.totalBilledTmd, 785742.5);
});

test('filterMapIssues filters accurately by sector, status, priority, and text query', () => {
  const sector9 = filterMapIssues(INITIAL_REPORTED_ISSUES, {
    sectorId: 'sector-09',
    status: 'All',
    priority: 'All',
    query: '',
  });
  assert.equal(sector9.length, 1);
  assert.equal(sector9[0].id, 'SR-2026-4102');

  const queryMatch = filterMapIssues(INITIAL_REPORTED_ISSUES, {
    sectorId: 'all',
    status: 'All',
    priority: 'All',
    query: 'Straight Highway',
  });
  assert.equal(queryMatch.length, 1);
  assert.equal(queryMatch[0].id, 'MCPD-2026-8841');
});

test('createTrackingId formats sequential official IDs', () => {
  assert.equal(createTrackingId('MCPD', 0), 'MCPD-2026-8851');
  assert.equal(createTrackingId('SR', 4), 'SR-2026-4115');
  assert.equal(createTrackingId('REC', 2), 'REC-2026-7763');
});

test('validateCitizenRegistration rejects duplicates and invalid inputs, accepts valid registration', () => {
  const invalid = validateCitizenRegistration(
    {
      fullName: 'A',
      email: 'michaelsweet612@gmail.com',
      phone: '123',
      password: 'short',
      sectorId: '',
    },
    ['michaelsweet612@gmail.com']
  );
  assert.ok(invalid.fullName);
  assert.ok(invalid.email);
  assert.ok(invalid.phone);
  assert.ok(invalid.password);
  assert.ok(invalid.sectorId);

  const valid = validateCitizenRegistration(
    {
      fullName: 'Elena Vance',
      email: 'elena.vance@tbmg.gov',
      phone: '555-234-8910',
      password: 'SecurePassword#26',
      sectorId: 'sector-03',
    },
    ['michaelsweet612@gmail.com']
  );
  assert.deepEqual(valid, {});
  assert.equal(createCitizenTrackingId(3), 'CIT-902-4423');
});

test('validateAppointmentDraft, validateCitationAppeal, appeal bond, and verification seal work accurately', () => {
  const badAppt = validateAppointmentDraft({
    applicantName: '',
    email: 'invalid',
    phone: '12',
    date: '',
    timeSlot: '',
    serviceCategories: [],
    notes: '',
  });
  assert.ok(badAppt.applicantName);
  assert.ok(badAppt.email);
  assert.ok(badAppt.serviceCategories);

  const goodAppt = validateAppointmentDraft({
    applicantName: 'Michael Sweet',
    email: 'michaelsweet612@gmail.com',
    phone: '647-244-0319',
    date: '2026-12-30',
    timeSlot: '2:00 PM TST',
    serviceCategories: ['Trustable Water Initiative'],
    notes: 'Filtration review',
  });
  assert.deepEqual(goodAppt, {});

  assert.ok(validateCitationAppeal({ grounds: '', statement: 'too short', evidenceRef: '' }).statement);
  assert.deepEqual(
    validateCitationAppeal({
      grounds: 'Telemetry Error',
      statement: 'Official station clock drifted during storm surge event in Sector 04.',
      evidenceRef: 'CAM-04',
    }),
    {}
  );

  assert.equal(computeStatutoryAppealBond(3135.3, true), 25);
  assert.equal(computeStatutoryAppealBond(10000, false), 5000);
  assert.equal(computeStatutoryAppealBond(785742.5, false), 157148.5);

  const sealA = generateVerificationSeal('REC-2026-7741');
  const sealB = generateVerificationSeal('REC-2026-7741');
  assert.match(sealA, /^TBMG-SEAL-[0-9A-F]{8}$/);
  assert.equal(sealA, sealB);
});
