import { TicketPricingService, BASE_PRICE_EUR, VAT_RATE, DEFAULT_EVENT_DATE } from './ticket-pricing.service';
import { AttendeeStatus, SponsorLevel, DateTier, TicketOptions } from '../models/ticket-options.model';

function d(s: string): Date { return new Date(s); }

describe('TicketPricingService', () => {
  let service: TicketPricingService;

  beforeEach(() => {
    service = new TicketPricingService();
  });

  it('should compute Regular price for Standard attendee', () => {
    const options: TicketOptions = {
      status: AttendeeStatus.Standard,
      purchaseDate: d('2025-10-20'), // Regular window
      isReturningAttendee: false,
      groupSize: 1,
      sponsorLevel: SponsorLevel.None,
      eventDate: DEFAULT_EVENT_DATE,
    };
    const r = service.calculatePrice(options);
    expect(r.dateTier).toBe(DateTier.Regular);
    expect(r.net).toBe(200);
    expect(r.gross).toBe(240);
    expect(r.isFree).toBeFalse();
  });

  it('should apply student + early bird + returning discounts cumulatively', () => {
    const options: TicketOptions = {
      status: AttendeeStatus.Student, // -30%
      purchaseDate: d('2025-07-01'), // Early bird (<= 3 months before 2025-11-20)
      isReturningAttendee: true, // -10%
      groupSize: 1,
      sponsorLevel: SponsorLevel.None,
      eventDate: DEFAULT_EVENT_DATE,
    };
    const r = service.calculatePrice(options);
    // Factor = 1 * 0.7 * 0.75 * 0.9 = 0.4725
    expect(r.factor).toBeCloseTo(0.4725, 5);
    expect(r.net).toBeCloseTo(BASE_PRICE_EUR * 0.4725, 2);
    expect(r.gross).toBeCloseTo((BASE_PRICE_EUR * 0.4725) * (1 + VAT_RATE), 2);
    expect(r.isFree).toBeFalse();
  });

  it('should apply last-minute and job seeker and group discounts', () => {
    const options: TicketOptions = {
      status: AttendeeStatus.JobSeeker, // 0.8
      purchaseDate: d('2025-11-19'), // Last minute (> 7 days before)
      isReturningAttendee: false,
      groupSize: 5, // -5%
      sponsorLevel: SponsorLevel.None,
      eventDate: DEFAULT_EVENT_DATE,
    };
    const r = service.calculatePrice(options);
    // factor = 0.8 * 1.15 * 0.95 = 0.874
    expect(r.factor).toBeCloseTo(0.874, 5);
    expect(r.net).toBeCloseTo(174.8, 2);
    expect(r.gross).toBeCloseTo(209.76, 2);
  });

  it('should be free for Sponsor Gold', () => {
    const options: TicketOptions = {
      status: AttendeeStatus.Standard,
      purchaseDate: d('2025-10-10'),
      isReturningAttendee: false,
      groupSize: 1,
      sponsorLevel: SponsorLevel.Gold,
      eventDate: DEFAULT_EVENT_DATE,
    };
    const r = service.calculatePrice(options);
    expect(r.isFree).toBeTrue();
    expect(r.gross).toBe(0);
    expect(r.net).toBe(0);
  });

  it('should be free for Speaker', () => {
    const options: TicketOptions = {
      status: AttendeeStatus.Speaker,
      purchaseDate: d('2025-10-10'),
      isReturningAttendee: true,
      groupSize: 10,
      sponsorLevel: SponsorLevel.None,
      eventDate: DEFAULT_EVENT_DATE,
    };
    const r = service.calculatePrice(options);
    expect(r.isFree).toBeTrue();
    expect(r.gross).toBe(0);
  });

  it('should compute date tiers correctly', () => {
    const eventDate = d('2025-11-20');
    expect(service.getDateTier(d('2025-07-01'), eventDate)).toBe(DateTier.EarlyBird); // <= Aug 20
    expect(service.getDateTier(d('2025-10-15'), eventDate)).toBe(DateTier.Regular);
    expect(service.getDateTier(d('2025-11-19'), eventDate)).toBe(DateTier.LastMinute);
  });
});
