import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { TicketPriceComponent } from './ticket-price.component';
import { TicketPricingService, PriceBreakdown } from '../../services/ticket-pricing.service';
import { TicketMessageService } from '../../services/ticket-message.service';
import { AttendeeStatus, SponsorLevel, TicketOptions, DateTier } from '../../models/ticket-options.model';

describe('TicketPriceComponentAugmentedPrompt', () => {
  let fixture: ComponentFixture<TicketPriceComponent>;
  let component: TicketPriceComponent;
  let pricingSpy: jasmine.SpyObj<TicketPricingService>;
  let messageSpy: jasmine.SpyObj<TicketMessageService>;
  let po: TicketPricePO;

  

  const breakdown = (overrides: Partial<PriceBreakdown> = {}): PriceBreakdown => ({
    base: 200,
    factor: 1,
    net: 200,
    vat: 40,
    gross: 240,
    dateTier: DateTier.Regular,
    isFree: false,
    ...overrides,
  });

  beforeEach(async () => {
    pricingSpy = jasmine.createSpyObj<TicketPricingService>('TicketPricingService', ['calculatePrice']);
    messageSpy = jasmine.createSpyObj<TicketMessageService>('TicketMessageService', ['getMessage']);

    pricingSpy.calculatePrice.and.returnValue(breakdown());
    messageSpy.getMessage.and.returnValue('✅ Standard');

    await TestBed.configureTestingModule({
      imports: [TicketPriceComponent],
      providers: [
        { provide: TicketPricingService, useValue: pricingSpy },
        { provide: TicketMessageService, useValue: messageSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TicketPriceComponent);
    component = fixture.componentInstance;
    po = new TicketPricePO(fixture);

    // Initial change detection triggers computed evaluations
    fixture.detectChanges();
  });

  afterEach(() => {
    // Ensure spies are clean between tests
    pricingSpy.calculatePrice.calls.reset();
    messageSpy.getMessage.calls.reset();
  });

  it('renders initial message and final price from services', () => {
    // Arrange
    const expectedBreakdown = breakdown();
    const expectedMessage = '✅ Standard';

    // Act
    // (Initial detectChanges already executed)

    // Assert
    expect(pricingSpy.calculatePrice).toHaveBeenCalledTimes(1);
    expect(pricingSpy.calculatePrice).toHaveBeenCalledWith(jasmine.objectContaining({
      status: AttendeeStatus.Standard,
      isReturningAttendee: false,
      groupSize: 1,
      sponsorLevel: SponsorLevel.None,
      purchaseDate: jasmine.any(Date),
    }));
    expect(messageSpy.getMessage).toHaveBeenCalledTimes(1);
    expect(messageSpy.getMessage).toHaveBeenCalledWith(jasmine.objectContaining({
      status: AttendeeStatus.Standard,
      isReturningAttendee: false,
      groupSize: 1,
      sponsorLevel: SponsorLevel.None,
      purchaseDate: jasmine.any(Date),
    }));
    expect(po.getMessageText()).toBe(expectedMessage);
    expect(po.getFinalPriceText()).toContain(String(expectedBreakdown.gross));
  });

  it('updates breakdown and final price when status changes after debounce', fakeAsync(() => {
    // Arrange
    pricingSpy.calculatePrice.calls.reset();
    messageSpy.getMessage.calls.reset();
    pricingSpy.calculatePrice.and.returnValues(
      breakdown(),
      breakdown({ gross: 180, net: 150, vat: 30 })
    );
    messageSpy.getMessage.and.returnValues('✅ Standard', '🎓 Student | 🚀 Early Bird');

    // Act
    po.setStatus(AttendeeStatus.Student);
    tick(300);
    fixture.detectChanges();

    // Assert
    expect(pricingSpy.calculatePrice).toHaveBeenCalled();
    const lastArgs = pricingSpy.calculatePrice.calls.mostRecent().args[0] as TicketOptions;
    expect(lastArgs.status).toBe(AttendeeStatus.Student);
    expect(po.getFinalPriceText()).toContain('180');
    expect(po.getMessageText()).toContain('Student');
  }));

  it('shows free badge when breakdown indicates free ticket', fakeAsync(() => {
    // Arrange
    pricingSpy.calculatePrice.and.returnValue(breakdown({ isFree: true, gross: 0, net: 0, vat: 0 }));

    // Act
    // Trigger an actual form change to emit through the debounced pipeline
    po.setGroupSize(2);
    tick(300);
    fixture.detectChanges();

    // Assert
    expect(po.getFreeBadge()).not.toBeNull();
    expect(po.getFinalPriceText()).toContain('0');
  }));

  it('debounces rapid changes and triggers a single recomputation', fakeAsync(() => {
    // Arrange
    pricingSpy.calculatePrice.calls.reset();

    // Act
    po.setStatus(AttendeeStatus.Student);
    po.setStatus(AttendeeStatus.JobSeeker);
    po.setStatus(AttendeeStatus.Standard);
    tick(150);
    po.setSponsorLevel(SponsorLevel.Silver);
    tick(100); // still below 300ms total since last change

    // Assert (no call yet due to debounce)
    expect(pricingSpy.calculatePrice).toHaveBeenCalledTimes(0);

    // Act - let debounce window elapse
    tick(50); // total >= 300ms since last change
    fixture.detectChanges();

    // Assert
    expect(pricingSpy.calculatePrice).toHaveBeenCalledTimes(1);
  }));

  it('does not recompute when setting same value (distinctUntilChanged)', fakeAsync(() => {
    // Arrange
    pricingSpy.calculatePrice.calls.reset();

    // Act
    // First emit a real change to establish the previous value in the stream
    po.setGroupSize(2);
    tick(310);
    fixture.detectChanges();
    pricingSpy.calculatePrice.calls.reset();

    // Now set the same value again; should be filtered by distinctUntilChanged
    po.setGroupSize(2);
    tick(310);
    fixture.detectChanges();

    // Assert
    expect(pricingSpy.calculatePrice).toHaveBeenCalledTimes(0);
  }));
});

class TicketPricePO {
  constructor(private readonly fixture: ComponentFixture<TicketPriceComponent>) {}

  getMessageText(): string {
    const el = this.fixture.nativeElement.querySelector('.summary-heading') as HTMLElement | null;
    return el?.textContent?.trim() ?? '';
    }

  getFinalPriceText(): string {
    const el = this.fixture.nativeElement.querySelector('[data-testid="final-price"]') as HTMLElement | null;
    return el?.textContent?.trim() ?? '';
  }

  getFreeBadge(): HTMLElement | null {
    return this.fixture.nativeElement.querySelector('[data-testid="free-badge"]') as HTMLElement | null;
  }

  setStatus(status: AttendeeStatus): void {
    this.fixture.componentInstance.ticketForm.controls.status.setValue(status);
  }

  setSponsorLevel(level: SponsorLevel): void {
    this.fixture.componentInstance.ticketForm.controls.sponsorLevel.setValue(level);
  }

  setGroupSize(size: number): void {
    this.fixture.componentInstance.ticketForm.controls.groupSize.setValue(size);
  }
}
