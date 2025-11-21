import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { TicketPriceComponent } from './ticket-price.component';
import { AttendeeStatus, SponsorLevel, TicketOptions, DateTier } from '../../models/ticket-options.model';
import { PriceBreakdown, TicketPricingService } from '../../services/ticket-pricing.service';
import { TicketMessageService } from '../../services/ticket-message.service';

describe('TicketPriceComponent', () => {
  let fixture: ComponentFixture<TicketPriceComponent>;
  let component: TicketPriceComponent;
  let host: HTMLElement;
  let page: TicketPricePO;

  let pricingServiceSpy: jasmine.SpyObj<TicketPricingService>;
  let messageServiceSpy: jasmine.SpyObj<TicketMessageService>;

  const defaultOptions: TicketOptions = {
    status: AttendeeStatus.Standard,
    purchaseDate: new Date(),
    isReturningAttendee: false,
    groupSize: 1,
    sponsorLevel: SponsorLevel.None,
  };

  const defaultBreakdown: PriceBreakdown = {
    base: 100,
    factor: 1,
    net: 100,
    vat: 20,
    gross: 120,
    dateTier: DateTier.Regular,
    isFree: false,
  };

  beforeEach(async () => {
    pricingServiceSpy = jasmine.createSpyObj<TicketPricingService>('TicketPricingService', ['calculatePrice']);
    messageServiceSpy = jasmine.createSpyObj<TicketMessageService>('TicketMessageService', ['getMessage']);

    pricingServiceSpy.calculatePrice.and.returnValue(defaultBreakdown);
    messageServiceSpy.getMessage.and.returnValue('Welcome to DevFest!');

    await TestBed.configureTestingModule({
      imports: [TicketPriceComponent],
      providers: [
        { provide: TicketPricingService, useValue: pricingServiceSpy },
        { provide: TicketMessageService, useValue: messageServiceSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TicketPriceComponent);
    component = fixture.componentInstance;
    host = fixture.nativeElement as HTMLElement;
    page = new TicketPricePO(host);
  });

  describe('creation', () => {
    it('creates the component', () => {
      // Arrange
      // Act
      fixture.detectChanges();
      // Assert
      expect(component).toBeTruthy();
    });
  });

  describe('form initialization', () => {
    it('initializes with default status Standard', () => {
      // Arrange
      // Act
      const status = component.ticketForm.controls.status.value;
      // Assert
      expect(status).toBe(AttendeeStatus.Standard);
    });

    it('initializes purchaseDate with today date', () => {
      // Arrange
      // Act
      const purchaseDate = component.ticketForm.controls.purchaseDate.value;
      // Assert
      expect(purchaseDate).toEqual(jasmine.any(Date));
      expect((purchaseDate as Date).toDateString()).toBe(new Date().toDateString());
    });

    it('initializes isReturningAttendee as false', () => {
      // Arrange
      // Act
      const returning = component.ticketForm.controls.isReturningAttendee.value;
      // Assert
      expect(returning).toBeFalse();
    });

    it('initializes groupSize as 1', () => {
      // Arrange
      // Act
      const groupSize = component.ticketForm.controls.groupSize.value;
      // Assert
      expect(groupSize).toBe(1);
    });

    it('initializes sponsorLevel as None', () => {
      // Arrange
      // Act
      const sponsor = component.ticketForm.controls.sponsorLevel.value;
      // Assert
      expect(sponsor).toBe(SponsorLevel.None);
    });
  });

  describe('validation', () => {
    it('marks status as required', () => {
      // Arrange
      const control = component.ticketForm.controls.status;
      // Act
      // Force invalid value via cast to bypass non-nullable typing for test purposes
      control.setValue(undefined as unknown as AttendeeStatus);
      // Assert
      expect(control.invalid).toBeTrue();
      expect(control.hasError('required')).toBeTrue();
    });

    it('marks purchaseDate as required', () => {
      // Arrange
      const control = component.ticketForm.controls.purchaseDate;
      // Act
      control.setValue(undefined as unknown as Date);
      // Assert
      expect(control.invalid).toBeTrue();
      expect(control.hasError('required')).toBeTrue();
    });

    it('enforces groupSize minimum of 1', () => {
      // Arrange
      const control = component.ticketForm.controls.groupSize;
      // Act
      control.setValue(0);
      // Assert
      expect(control.invalid).toBeTrue();
      expect(control.hasError('min')).toBeTrue();
    });
  });

  describe('service interactions', () => {
    it('calls pricing service on initial render with initial options', () => {
      // Arrange
      // Act
      fixture.detectChanges();
      // Assert
      expect(pricingServiceSpy.calculatePrice).toHaveBeenCalledTimes(1);
      expect(pricingServiceSpy.calculatePrice).toHaveBeenCalledWith(
        jasmine.objectContaining({
          status: AttendeeStatus.Standard,
          isReturningAttendee: false,
          groupSize: 1,
          sponsorLevel: SponsorLevel.None,
          purchaseDate: jasmine.any(Date),
        })
      );
    });

    it('calls message service on initial render with initial options', () => {
      // Arrange
      // Act
      fixture.detectChanges();
      // Assert
      expect(messageServiceSpy.getMessage).toHaveBeenCalledTimes(1);
      expect(messageServiceSpy.getMessage).toHaveBeenCalledWith(
        jasmine.objectContaining({
          status: AttendeeStatus.Standard,
          isReturningAttendee: false,
          groupSize: 1,
          sponsorLevel: SponsorLevel.None,
          purchaseDate: jasmine.any(Date),
        })
      );
    });

    it('debounces form changes by 300ms before calling services', fakeAsync(() => {
      // Arrange
      fixture.detectChanges();
      pricingServiceSpy.calculatePrice.calls.reset();
      messageServiceSpy.getMessage.calls.reset();
      // Act
      page.setGroupSize(2);
      // Before debounce completes
      tick(299);
      fixture.detectChanges();
      // Assert
      expect(pricingServiceSpy.calculatePrice).not.toHaveBeenCalled();
      expect(messageServiceSpy.getMessage).not.toHaveBeenCalled();
      // Act
      tick(1);
      fixture.detectChanges();
      // Assert
      expect(pricingServiceSpy.calculatePrice).toHaveBeenCalledTimes(1);
      expect(messageServiceSpy.getMessage).toHaveBeenCalledTimes(1);
    }));

    it('does not call services when values are unchanged (distinctUntilChanged)', fakeAsync(() => {
      // Arrange
      fixture.detectChanges();
      pricingServiceSpy.calculatePrice.calls.reset();
      messageServiceSpy.getMessage.calls.reset();
      // Act: set to same value as current
      page.setGroupSize(1);
      tick(350);
      fixture.detectChanges();
      // Assert
      expect(pricingServiceSpy.calculatePrice).not.toHaveBeenCalled();
      expect(messageServiceSpy.getMessage).not.toHaveBeenCalled();
    }));

    it('calls services when values change to a new state', fakeAsync(() => {
      // Arrange
      fixture.detectChanges();
      pricingServiceSpy.calculatePrice.calls.reset();
      messageServiceSpy.getMessage.calls.reset();
      // Act
      page.toggleReturning(true);
      tick(300);
      fixture.detectChanges();
      // Assert
      expect(pricingServiceSpy.calculatePrice).toHaveBeenCalledTimes(1);
      expect(messageServiceSpy.getMessage).toHaveBeenCalledTimes(1);
      const lastArgs = pricingServiceSpy.calculatePrice.calls.mostRecent().args[0] as TicketOptions;
      expect(lastArgs.isReturningAttendee).toBeTrue();
    }));

    it('uses the latest values when multiple quick changes occur (switching before debounce completes)', fakeAsync(() => {
      // Arrange
      fixture.detectChanges();
      pricingServiceSpy.calculatePrice.calls.reset();
      messageServiceSpy.getMessage.calls.reset();
      // Act: multiple rapid changes
      page.setGroupSize(2);
      tick(100);
      page.setGroupSize(3);
      tick(100);
      page.setGroupSize(4);
      // Let debounce complete
      tick(300);
      fixture.detectChanges();
      // Assert
      expect(pricingServiceSpy.calculatePrice).toHaveBeenCalledTimes(1);
      const last = pricingServiceSpy.calculatePrice.calls.mostRecent().args[0] as TicketOptions;
      expect(last.groupSize).toBe(4);
    }));
  });

  describe('computed signals and UI rendering', () => {
    it('renders the message heading from message service', () => {
      // Arrange
      // Act
      fixture.detectChanges();
      // Assert
      expect(page.summaryHeading()?.textContent).toContain('Welcome to DevFest!');
    });

    it('renders the final gross price using currency pipe', () => {
      // Arrange
      // Act
      fixture.detectChanges();
      const text = page.finalPrice()?.textContent ?? '';
      // Assert
      expect(text).toContain('120');
    });

    it('shows the free badge when breakdown.isFree is true', fakeAsync(() => {
      // Arrange
      pricingServiceSpy.calculatePrice.and.returnValue({
        ...defaultBreakdown,
        isFree: true,
      });
      // Act: trigger recompute via form change
      fixture.detectChanges();
      component.ticketForm.controls.groupSize.setValue(2);
      tick(300);
      fixture.detectChanges();
      // Assert
      expect(page.freeBadge()).not.toBeNull();
    }));

    it('hides the free badge when breakdown.isFree is false', () => {
      // Arrange
      pricingServiceSpy.calculatePrice.and.returnValue({
        ...defaultBreakdown,
        isFree: false,
      });
      // Act
      fixture.detectChanges();
      // Assert
      expect(page.freeBadge()).toBeNull();
    });

    it('renders base, net, vat, and date tier from breakdown', () => {
      // Arrange
      fixture.detectChanges();
      const content = (host.textContent ?? '').replace(/\s+/g, ' ');
      // Act
      // Assert
      expect(content).toContain('Base price');
      expect(content).toContain('Net price');
      expect(content).toContain('VAT');
      expect(content).toContain('Date tier');
      expect(content).toContain('Regular');
    });
  });

  describe('user interactions (DOM -> form)', () => {
    it('updates form when user selects a different attendee status', fakeAsync(() => {
      // Arrange
      fixture.detectChanges();
      pricingServiceSpy.calculatePrice.calls.reset();
      // Act
      page.selectStatus(AttendeeStatus.Student);
      tick(300);
      fixture.detectChanges();
      // Assert
      const args = pricingServiceSpy.calculatePrice.calls.mostRecent().args[0] as TicketOptions;
      expect(args.status).toBe(AttendeeStatus.Student);
    }));

    it('updates form when user changes the purchase date', fakeAsync(() => {
      // Arrange
      fixture.detectChanges();
      pricingServiceSpy.calculatePrice.calls.reset();
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      // Act
      page.setPurchaseDate(tomorrow.toISOString().substring(0, 10));
      tick(300);
      fixture.detectChanges();
      // Assert
      const args = pricingServiceSpy.calculatePrice.calls.mostRecent().args[0] as TicketOptions;
      expect(new Date(args.purchaseDate).toDateString()).toBe(tomorrow.toDateString());
    }));

    it('updates form when user toggles returning attendee checkbox', fakeAsync(() => {
      // Arrange
      fixture.detectChanges();
      pricingServiceSpy.calculatePrice.calls.reset();
      // Act
      page.toggleReturning(true);
      tick(300);
      fixture.detectChanges();
      // Assert
      const args = pricingServiceSpy.calculatePrice.calls.mostRecent().args[0] as TicketOptions;
      expect(args.isReturningAttendee).toBeTrue();
    }));

    it('updates form when user selects a sponsor level', fakeAsync(() => {
      // Arrange
      fixture.detectChanges();
      pricingServiceSpy.calculatePrice.calls.reset();
      // Act
      page.selectSponsor(SponsorLevel.Gold);
      tick(300);
      fixture.detectChanges();
      // Assert
      const args = pricingServiceSpy.calculatePrice.calls.mostRecent().args[0] as TicketOptions;
      expect(args.sponsorLevel).toBe(SponsorLevel.Gold);
    }));

    it('updates form when user enters a new group size', fakeAsync(() => {
      // Arrange
      fixture.detectChanges();
      pricingServiceSpy.calculatePrice.calls.reset();
      // Act
      page.setGroupSize(5);
      tick(300);
      fixture.detectChanges();
      // Assert
      const args = pricingServiceSpy.calculatePrice.calls.mostRecent().args[0] as TicketOptions;
      expect(args.groupSize).toBe(5);
    }));
  });

  describe('accessibility and structure', () => {
    it('associates labels with controls via for/id', () => {
      // Arrange
      // Act
      fixture.detectChanges();
      const statusLabel = host.querySelector('label[for="status"]');
      const dateLabel = host.querySelector('label[for="purchaseDate"]');
      const returningLabel = host.querySelector('label[for="isReturning"]');
      const sponsorLabel = host.querySelector('label[for="sponsor"]');
      const groupSizeLabel = host.querySelector('label[for="groupSize"]');
      // Assert
      expect(statusLabel).not.toBeNull();
      expect(dateLabel).not.toBeNull();
      expect(returningLabel).not.toBeNull();
      expect(sponsorLabel).not.toBeNull();
      expect(groupSizeLabel).not.toBeNull();
      expect(host.querySelector('#status')).not.toBeNull();
      expect(host.querySelector('#purchaseDate')).not.toBeNull();
      expect(host.querySelector('#isReturning')).not.toBeNull();
      expect(host.querySelector('#sponsor')).not.toBeNull();
      expect(host.querySelector('#groupSize')).not.toBeNull();
    });

    it('displays a pay button', () => {
      // Arrange
      // Act
      fixture.detectChanges();
      // Assert
      expect(page.payButton()).not.toBeNull();
    });
  });
});

// Page Object Model (POM)
class TicketPricePO {
  constructor(private readonly container: HTMLElement) {}

  // Element getters
  statusSelect(): HTMLSelectElement {
    return this.container.querySelector('#status') as HTMLSelectElement;
  }

  purchaseDateInput(): HTMLInputElement {
    return this.container.querySelector('#purchaseDate') as HTMLInputElement;
  }

  returningCheckbox(): HTMLInputElement {
    return this.container.querySelector('#isReturning') as HTMLInputElement;
  }

  sponsorSelect(): HTMLSelectElement {
    return this.container.querySelector('#sponsor') as HTMLSelectElement;
  }

  groupSizeInput(): HTMLInputElement {
    return this.container.querySelector('#groupSize') as HTMLInputElement;
  }

  summaryHeading(): HTMLElement | null {
    return this.container.querySelector('.summary-heading');
  }

  finalPrice(): HTMLElement | null {
    return this.container.querySelector('[data-testid="final-price"]');
  }

  freeBadge(): HTMLElement | null {
    return this.container.querySelector('[data-testid="free-badge"]');
  }

  payButton(): HTMLButtonElement | null {
    return this.container.querySelector('.pay-btn') as HTMLButtonElement | null;
  }

  // User-like actions
  selectStatus(value: AttendeeStatus): void {
    const select = this.statusSelect();
    const indexMap: Record<AttendeeStatus, number> = {
      [AttendeeStatus.Standard]: 0,
      [AttendeeStatus.Student]: 1,
      [AttendeeStatus.JobSeeker]: 2,
      [AttendeeStatus.Speaker]: 3,
    } as const;
    select.selectedIndex = indexMap[value];
    select.dispatchEvent(new Event('change'));
  }

  setPurchaseDate(isoDate: string): void {
    const input = this.purchaseDateInput();
    input.value = isoDate;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('change'));
  }

  toggleReturning(checked: boolean): void {
    const input = this.returningCheckbox();
    input.checked = checked;
    input.dispatchEvent(new Event('change'));
    input.dispatchEvent(new Event('input'));
  }

  selectSponsor(value: SponsorLevel): void {
    const select = this.sponsorSelect();
    const indexMap: Record<SponsorLevel, number> = {
      [SponsorLevel.None]: 0,
      [SponsorLevel.Silver]: 1,
      [SponsorLevel.Gold]: 2,
      [SponsorLevel.Platinum]: 3,
    } as const;
    select.selectedIndex = indexMap[value];
    select.dispatchEvent(new Event('change'));
  }

  setGroupSize(value: number): void {
    const input = this.groupSizeInput();
    input.valueAsNumber = value;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('change'));
  }

  clickPay(): void {
    this.payButton()?.click();
  }
}
