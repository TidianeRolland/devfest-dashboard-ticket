import {
  TicketPricingService,
  BASE_PRICE_EUR,
  VAT_RATE,
  DEFAULT_EVENT_DATE,
} from './ticket-pricing.service';
import {
  AttendeeStatus,
  DateTier,
  SponsorLevel,
  TicketOptions,
} from '../models/ticket-options.model';

xdescribe('TicketPricingServiceAugmentedPrompt', () => {
  let service: TicketPricingService;

  beforeEach(() => {
    // Arrange
    service = new TicketPricingService();
  });

  describe('getDateTier', () => {
    const eventDate = new Date(2025, 10, 20); // 2025-11-20 (months are 0-indexed)
    const earlyBirdBoundary = new Date(2025, 7, 20); // 2025-08-20 (3 months before)
    const lastMinuteBoundary = new Date(2025, 10, 13); // 2025-11-13 (7 days before)

    it('should return EarlyBird when purchaseDate is exactly on the early bird boundary', () => {
      // Arrange
      const purchaseDate = new Date(earlyBirdBoundary);

      // Act
      const tier = service.getDateTier(purchaseDate, eventDate);

      // Assert
      expect(tier).toBe(DateTier.EarlyBird);
    });

    it('should return EarlyBird when purchaseDate is before the early bird boundary', () => {
      // Arrange
      const purchaseDate = new Date(2025, 7, 1); // 2025-08-01

      // Act
      const tier = service.getDateTier(purchaseDate, eventDate);

      // Assert
      expect(tier).toBe(DateTier.EarlyBird);
    });

    it('should return Regular when purchaseDate is strictly between early bird and last minute boundaries', () => {
      // Arrange
      const purchaseDate = new Date(2025, 9, 1); // 2025-10-01

      // Act
      const tier = service.getDateTier(purchaseDate, eventDate);

      // Assert
      expect(tier).toBe(DateTier.Regular);
    });

    it('should return Regular when purchaseDate is exactly on the last minute boundary (not >)', () => {
      // Arrange
      const purchaseDate = new Date(lastMinuteBoundary);

      // Act
      const tier = service.getDateTier(purchaseDate, eventDate);

      // Assert
      expect(tier).toBe(DateTier.Regular);
    });

    it('should return LastMinute when purchaseDate is after the last minute boundary', () => {
      // Arrange
      const purchaseDate = new Date(2025, 10, 14); // 2025-11-14

      // Act
      const tier = service.getDateTier(purchaseDate, eventDate);

      // Assert
      expect(tier).toBe(DateTier.LastMinute);
    });
  });

  describe('calculatePrice', () => {
    const baseOptions = (overrides?: Partial<TicketOptions>): TicketOptions => ({
      status: AttendeeStatus.Standard,
      sponsorLevel: SponsorLevel.None,
      isReturningAttendee: false,
      groupSize: 1,
      purchaseDate: new Date(2025, 9, 1), // 2025-10-01 (Regular tier when eventDate is 2025-11-20)
      eventDate: new Date(2025, 10, 20),
      ...overrides,
    });

    it('should return free price for Gold sponsors', () => {
      // Arrange
      const options = baseOptions({ sponsorLevel: SponsorLevel.Gold });

      // Act
      const result = service.calculatePrice(options);

      // Assert
      expect(result.isFree).toBeTrue();
      expect(result.gross).toBe(0);
      expect(result.vat).toBe(0);
      expect(result.net).toBe(0);
      expect(result.factor).toBe(0);
      expect(result.base).toBe(BASE_PRICE_EUR);
      expect([DateTier.EarlyBird, DateTier.Regular, DateTier.LastMinute]).toContain(
        result.dateTier
      );
    });

    it('should return free price for Platinum sponsors', () => {
      // Arrange
      const options = baseOptions({ sponsorLevel: SponsorLevel.Platinum });

      // Act
      const result = service.calculatePrice(options);

      // Assert
      expect(result.isFree).toBeTrue();
      expect(result.gross).toBe(0);
      expect(result.vat).toBe(0);
      expect(result.net).toBe(0);
      expect(result.factor).toBe(0);
      expect(result.base).toBe(BASE_PRICE_EUR);
    });

    it('should return free price for Speakers regardless of sponsor level', () => {
      // Arrange
      const options = baseOptions({
        status: AttendeeStatus.Speaker,
        sponsorLevel: SponsorLevel.None,
      });

      // Act
      const result = service.calculatePrice(options);

      // Assert
      expect(result.isFree).toBeTrue();
      expect(result.gross).toBe(0);
      expect(result.vat).toBe(0);
      expect(result.net).toBe(0);
      expect(result.factor).toBe(0);
      expect(result.base).toBe(BASE_PRICE_EUR);
    });

    it('should apply no discount for Standard attendees on Regular tier', () => {
      // Arrange
      const options = baseOptions();

      // Act
      const result = service.calculatePrice(options);

      // Assert
      expect(result.isFree).toBeFalse();
      expect(result.dateTier).toBe(DateTier.Regular);
      expect(result.factor).toBe(1);
      expect(result.net).toBe(BASE_PRICE_EUR);
      expect(result.gross).toBe(Math.round(BASE_PRICE_EUR * (1 + VAT_RATE) * 100) / 100);
      expect(result.vat).toBe(Math.round((result.gross - result.net) * 100) / 100);
    });

    it('should apply 30% discount for Students', () => {
      // Arrange
      const options = baseOptions({ status: AttendeeStatus.Student });

      // Act
      const result = service.calculatePrice(options);

      // Assert
      expect(result.factor).toBeCloseTo(0.7, 10);
      expect(result.net).toBe(140);
      expect(result.gross).toBe(168);
      expect(result.vat).toBe(28);
    });

    it('should apply 20% discount for JobSeekers', () => {
      // Arrange
      const options = baseOptions({ status: AttendeeStatus.JobSeeker });

      // Act
      const result = service.calculatePrice(options);

      // Assert
      expect(result.factor).toBeCloseTo(0.8, 10);
      expect(result.net).toBe(160);
      expect(result.gross).toBe(192);
      expect(result.vat).toBe(32);
    });

    it('should apply -25% for EarlyBird tier', () => {
      // Arrange
      const options = baseOptions({
        purchaseDate: new Date(2025, 7, 20), // on early boundary
      });

      // Act
      const result = service.calculatePrice(options);

      // Assert
      expect(result.dateTier).toBe(DateTier.EarlyBird);
      expect(result.factor).toBeCloseTo(0.75, 10);
      expect(result.net).toBe(150);
      expect(result.gross).toBe(180);
      expect(result.vat).toBe(30);
    });

    it('should apply +15% for LastMinute tier', () => {
      // Arrange
      const options = baseOptions({
        purchaseDate: new Date(2025, 10, 14), // after last-minute boundary
      });

      // Act
      const result = service.calculatePrice(options);

      // Assert
      expect(result.dateTier).toBe(DateTier.LastMinute);
      expect(result.factor).toBeCloseTo(1.15, 10);
      expect(result.net).toBe(230);
      expect(result.gross).toBe(276);
      expect(result.vat).toBe(46);
    });

    it('should apply -10% for returning attendees', () => {
      // Arrange
      const options = baseOptions({ isReturningAttendee: true });

      // Act
      const result = service.calculatePrice(options);

      // Assert
      expect(result.factor).toBeCloseTo(0.9, 10);
      expect(result.net).toBe(180);
      expect(result.gross).toBe(216);
      expect(result.vat).toBe(36);
    });

    it('should apply group discount (-5%) only when groupSize >= 5', () => {
      // Arrange
      const optionsBelow = baseOptions({ groupSize: 4 });
      const optionsAt = baseOptions({ groupSize: 5 });

      // Act
      const resultBelow = service.calculatePrice(optionsBelow);
      const resultAt = service.calculatePrice(optionsAt);

      // Assert
      expect(resultBelow.factor).toBeCloseTo(1, 10);
      expect(resultAt.factor).toBeCloseTo(0.95, 10);
      expect(resultAt.net).toBe(190);
      expect(resultAt.gross).toBe(228);
      expect(resultAt.vat).toBe(38);
    });

    it('should combine discounts multiplicatively (Student, EarlyBird, Returning, Group >= 5)', () => {
      // Arrange
      const options = baseOptions({
        status: AttendeeStatus.Student, // x0.7
        purchaseDate: new Date(2025, 7, 20), // EarlyBird x0.75
        isReturningAttendee: true, // x0.9
        groupSize: 5, // x0.95
      });

      // Act
      const result = service.calculatePrice(options);

      // Assert
      const expectedFactor = 0.7 * 0.75 * 0.9 * 0.95; // 0.449875
      expect(result.dateTier).toBe(DateTier.EarlyBird);
      expect(result.factor).toBeCloseTo(expectedFactor, 10);
      expect(result.net).toBe(89.98); // round2(200 * 0.449875) => 89.98
      expect(result.gross).toBe(107.98); // round2(89.98 * 1.2) => 107.98
      expect(result.vat).toBe(18); // round2(107.98 - 89.98) => 18
    });

    it('should not mutate the input options object', () => {
      // Arrange
      const original: TicketOptions = baseOptions({
        status: AttendeeStatus.JobSeeker,
        isReturningAttendee: true,
        groupSize: 6,
        purchaseDate: new Date(2025, 9, 1),
      });
      const snapshot = {
        status: original.status,
        sponsorLevel: original.sponsorLevel,
        isReturningAttendee: original.isReturningAttendee,
        groupSize: original.groupSize,
        purchaseTime: original.purchaseDate.getTime(),
        eventTime: original.eventDate?.getTime(),
      };

      // Act
      void service.calculatePrice(original);

      // Assert
      expect(original.status).toBe(snapshot.status);
      expect(original.sponsorLevel).toBe(snapshot.sponsorLevel);
      expect(original.isReturningAttendee).toBe(snapshot.isReturningAttendee);
      expect(original.groupSize).toBe(snapshot.groupSize);
      expect(original.purchaseDate.getTime()).toBe(snapshot.purchaseTime);
      expect(original.eventDate?.getTime()).toBe(snapshot.eventTime);
    });

    it('should use the DEFAULT_EVENT_DATE when eventDate is not provided', () => {
      // Arrange
      const options: TicketOptions = baseOptions({ eventDate: undefined });
      const spy = spyOn(service, 'getDateTier').and.callThrough();

      // Act
      void service.calculatePrice(options);

      // Assert
      expect(spy).toHaveBeenCalledTimes(1);
      const [pd, ed] = spy.calls.mostRecent().args as [Date, Date];
      expect(ed).toBe(DEFAULT_EVENT_DATE); // identity check as implementation uses the constant reference
      expect(pd instanceof Date).toBeTrue();
    });

    it('should pass cloned Date instances to getDateTier for purchaseDate and provided eventDate', () => {
      // Arrange
      const providedPurchaseDate = new Date(2025, 8, 1);
      const providedEventDate = new Date(2025, 10, 20);
      const options: TicketOptions = baseOptions({
        purchaseDate: providedPurchaseDate,
        eventDate: providedEventDate,
      });
      const spy = spyOn(service, 'getDateTier').and.callThrough();

      // Act
      void service.calculatePrice(options);

      // Assert
      const [pd, ed] = spy.calls.mostRecent().args as [Date, Date];
      expect(pd).not.toBe(providedPurchaseDate);
      expect(ed).not.toBe(providedEventDate);
      expect(pd.getTime()).toBe(new Date(providedPurchaseDate).getTime());
      expect(ed.getTime()).toBe(new Date(providedEventDate).getTime());
    });

    it('should treat invalid purchaseDate as Regular tier and compute base price for Standard', () => {
      // Arrange
      const invalidDate = new Date('invalid'); // Invalid Date
      const options = baseOptions({ purchaseDate: invalidDate });

      // Act
      const result = service.calculatePrice(options);

      // Assert
      expect(result.dateTier).toBe(DateTier.Regular);
      expect(result.factor).toBe(1);
      expect(result.net).toBe(BASE_PRICE_EUR);
      expect(result.gross).toBe(Math.round(BASE_PRICE_EUR * (1 + VAT_RATE) * 100) / 100);
      expect(result.vat).toBe(Math.round((result.gross - result.net) * 100) / 100);
    });

    it('should not grant free price for Silver sponsors', () => {
      // Arrange
      const options = baseOptions({ sponsorLevel: SponsorLevel.Silver });

      // Act
      const result = service.calculatePrice(options);

      // Assert
      expect(result.isFree).toBeFalse();
      expect(result.net).toBeGreaterThan(0);
      expect(result.factor).toBeGreaterThan(0);
    });
  });
});
