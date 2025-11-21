import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { TicketPriceComponent } from './ticket-price.component';
import { TicketPricingService, PriceBreakdown } from '../../services/ticket-pricing.service';
import { TicketMessageService } from '../../services/ticket-message.service';
import { AttendeeStatus, SponsorLevel, DateTier } from '../../models/ticket-options.model';

describe('TicketPriceComponentBasicPrompt', () => {
  let fixture: ComponentFixture<TicketPriceComponent>;
  let component: TicketPriceComponent;
  let pricing: jasmine.SpyObj<TicketPricingService>;
  let message: jasmine.SpyObj<TicketMessageService>;

  beforeEach(() => {
    const pricingSpy = jasmine.createSpyObj<TicketPricingService>('TicketPricingService', ['calculatePrice']);
    const messageSpy = jasmine.createSpyObj<TicketMessageService>('TicketMessageService', ['getMessage']);

    TestBed.configureTestingModule({
      imports: [TicketPriceComponent],
      providers: [
        { provide: TicketPricingService, useValue: pricingSpy },
        { provide: TicketMessageService, useValue: messageSpy },
      ],
    });

    fixture = TestBed.createComponent(TicketPriceComponent);
    component = fixture.componentInstance;

    pricing = TestBed.inject(TicketPricingService) as jasmine.SpyObj<TicketPricingService>;
    message = TestBed.inject(TicketMessageService) as jasmine.SpyObj<TicketMessageService>;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should compute breakdown from pricing service for initial options', () => {
    const mockBreakdown: PriceBreakdown = {
      base: 200,
      factor: 1,
      net: 200,
      vat: 40,
      gross: 240,
      dateTier: DateTier.Regular,
      isFree: false,
    };
    pricing.calculatePrice.and.returnValue(mockBreakdown);

    const initialOptions = component.ticketOptions();
    const result = component.breakdown();

    expect(pricing.calculatePrice).toHaveBeenCalledWith(initialOptions);
    expect(result).toEqual(mockBreakdown);
  });

  it('should compute message from message service for initial options', () => {
    message.getMessage.and.returnValue('OK');

    const initialOptions = component.ticketOptions();
    const msg = component.message();

    expect(message.getMessage).toHaveBeenCalledWith(initialOptions);
    expect(msg).toBe('OK');
  });

  it('should update computed values after form changes (debounced)', fakeAsync(() => {
    const mockBreakdown: PriceBreakdown = {
      base: 200,
      factor: 0.7, // arbitrary after discounts
      net: 140,
      vat: 28,
      gross: 168,
      dateTier: DateTier.Regular,
      isFree: false,
    };
    pricing.calculatePrice.and.returnValue(mockBreakdown);
    message.getMessage.and.returnValue('Updated');

    pricing.calculatePrice.calls.reset();
    message.getMessage.calls.reset();

    const current = component.ticketForm.getRawValue();
    const updated = {
      ...current,
      status: AttendeeStatus.Student,
      isReturningAttendee: true,
      groupSize: 5,
      sponsorLevel: SponsorLevel.Gold,
    };

    component.ticketForm.setValue(updated);
    tick(300);

    // Access computed signals to trigger evaluation
    const breakdown = component.breakdown();
    const msg = component.message();

    expect(pricing.calculatePrice).toHaveBeenCalledWith(jasmine.objectContaining(updated));
    expect(message.getMessage).toHaveBeenCalledWith(jasmine.objectContaining(updated));

    expect(component.ticketOptions().status).toBe(AttendeeStatus.Student);
    expect(component.ticketOptions().groupSize).toBe(5);
    expect(breakdown).toEqual(mockBreakdown);
    expect(msg).toBe('Updated');
  }));
});
