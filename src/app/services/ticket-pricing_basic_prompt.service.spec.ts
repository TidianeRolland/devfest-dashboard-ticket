import { TicketPricingService, BASE_PRICE_EUR, DEFAULT_EVENT_DATE } from './ticket-pricing.service';
import {
  AttendeeStatus,
  DateTier,
  SponsorLevel,
  TicketOptions,
} from '../models/ticket-options.model';

xdescribe('TicketPricingServiceBasicPrompt', () => {
  let service: TicketPricingService;

  beforeEach(() => {
    service = new TicketPricingService();
  });

  function opts(partial: Partial<TicketOptions>): TicketOptions {
    return {
      status: AttendeeStatus.Standard,
      purchaseDate: new Date('2025-10-01T00:00:00Z'),
      isReturningAttendee: false,
      groupSize: 1,
      sponsorLevel: SponsorLevel.None,
      ...partial,
    } satisfies TicketOptions;
  }

  describe('getDateTier', () => {
    const eventDate = new Date('2025-11-20T00:00:00Z');

    it('should return EarlyBird when purchase date is on the early bird boundary', () => {
      const purchaseDate = new Date('2025-08-20T00:00:00Z');
      const tier = service.getDateTier(purchaseDate, eventDate);
      expect(tier).toBe(DateTier.EarlyBird);
    });

    it('should return LastMinute when purchase date is after the last-minute boundary', () => {
      const purchaseDate = new Date('2025-11-14T00:00:00Z');
      const tier = service.getDateTier(purchaseDate, eventDate);
      expect(tier).toBe(DateTier.LastMinute);
    });

    it('should return Regular when purchase date equals the last-minute boundary', () => {
      const purchaseDate = new Date('2025-11-13T00:00:00Z');
      const tier = service.getDateTier(purchaseDate, eventDate);
      expect(tier).toBe(DateTier.Regular);
    });
  });

  describe('calculatePrice - free cases', () => {
    it('should be free for speakers', () => {
      const result = service.calculatePrice(
        opts({ status: AttendeeStatus.Speaker, sponsorLevel: SponsorLevel.None })
      );
      expect(result.isFree).toBeTrue();
      expect(result.net).toBe(0);
      expect(result.gross).toBe(0);
      expect(result.vat).toBe(0);
      expect(result.factor).toBe(0);
      expect(result.base).toBe(BASE_PRICE_EUR);
      expect(Object.values(DateTier)).toContain(result.dateTier);
    });

    it('should be free for Gold and Platinum sponsors', () => {
      const gold = service.calculatePrice(
        opts({ sponsorLevel: SponsorLevel.Gold, status: AttendeeStatus.Standard })
      );
      const platinum = service.calculatePrice(
        opts({ sponsorLevel: SponsorLevel.Platinum, status: AttendeeStatus.Standard })
      );

      [gold, platinum].forEach((r) => {
        expect(r.isFree).toBeTrue();
        expect(r.net).toBe(0);
        expect(r.gross).toBe(0);
        expect(r.vat).toBe(0);
        expect(r.factor).toBe(0);
        expect(r.base).toBe(BASE_PRICE_EUR);
      });
    });
  });

  describe('calculatePrice - regular pricing', () => {
    it('should calculate standard attendee with regular tier and no discounts', () => {
      const result = service.calculatePrice(
        opts({
          status: AttendeeStatus.Standard,
          sponsorLevel: SponsorLevel.None,
          purchaseDate: new Date('2025-10-01T00:00:00Z'),
          groupSize: 1,
          isReturningAttendee: false,
          eventDate: new Date('2025-11-20T00:00:00Z'),
        })
      );

      expect(result.isFree).toBeFalse();
      expect(result.dateTier).toBe(DateTier.Regular);
      expect(result.factor).toBeCloseTo(1, 10);
      expect(result.net).toBe(200);
      expect(result.gross).toBe(240);
      expect(result.vat).toBe(40);
    });

    it('should apply student, early bird, returning, and group discounts cumulatively', () => {
      const result = service.calculatePrice(
        opts({
          status: AttendeeStatus.Student,
          sponsorLevel: SponsorLevel.None,
          purchaseDate: new Date('2025-08-10T00:00:00Z'),
          isReturningAttendee: true,
          groupSize: 5,
          eventDate: new Date('2025-11-20T00:00:00Z'),
        })
      );

      expect(result.dateTier).toBe(DateTier.EarlyBird);
      expect(result.factor).toBeCloseTo(0.448875, 10);

      expect(result.net).toBe(89.78);
      expect(result.gross).toBe(107.74);
      expect(result.vat).toBe(17.96);
    });

    it('should apply job seeker and last minute adjustments', () => {
      const result = service.calculatePrice(
        opts({
          status: AttendeeStatus.JobSeeker,
          purchaseDate: new Date('2025-11-14T00:00:00Z'),
          groupSize: 1,
          isReturningAttendee: false,
          eventDate: new Date('2025-11-20T00:00:00Z'),
        })
      );

      expect(result.dateTier).toBe(DateTier.LastMinute);
      expect(result.factor).toBeCloseTo(0.92, 10);
      expect(result.net).toBe(184);
      expect(result.gross).toBe(220.8);
      expect(result.vat).toBe(36.8);
    });

    it('should apply group discount when group size is 5 or more', () => {
      const result = service.calculatePrice(
        opts({
          status: AttendeeStatus.Standard,
          purchaseDate: new Date('2025-10-01T00:00:00Z'),
          groupSize: 5,
          eventDate: new Date('2025-11-20T00:00:00Z'),
        })
      );

      expect(result.dateTier).toBe(DateTier.Regular);
      expect(result.factor).toBeCloseTo(0.95, 10);
      expect(result.net).toBe(190);
      expect(result.gross).toBe(228);
      expect(result.vat).toBe(38);
    });
  });

  describe('calculatePrice - default event date', () => {
    it('should use DEFAULT_EVENT_DATE when eventDate is not provided', () => {
      const result = service.calculatePrice(
        opts({ purchaseDate: new Date('2025-08-10T00:00:00Z'), eventDate: undefined })
      );

      expect(DEFAULT_EVENT_DATE.toISOString().startsWith('2025-11-20')).toBeTrue();
      expect(result.dateTier).toBe(DateTier.EarlyBird);
    });
  });
});
