import { getLocalDayInfo } from '@/domain/sessions/sessionRecord';

describe('getLocalDayInfo', () => {
  it('computes YYYY-MM-DD in the specified IANA timezone rather than slicing UTC', () => {
    // 2026-12-15T20:00:00.000Z is already 2026-12-16 in Asia/Kolkata (UTC+5:30)
    const utcMs = Date.parse('2026-12-15T20:00:00.000Z');

    const kolkata = getLocalDayInfo(utcMs, 'Asia/Kolkata');
    expect(kolkata.timezone).toBe('Asia/Kolkata');
    expect(kolkata.localDayKey).toBe('2026-12-16');

    const newYork = getLocalDayInfo(utcMs, 'America/New_York');
    expect(newYork.timezone).toBe('America/New_York');
    expect(newYork.localDayKey).toBe('2026-12-15');
  });
});
