import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCitationAssessment,
  createTrackingId,
  filterMapIssues,
  generateDemoTotp,
  routeCitizenIssue,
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
