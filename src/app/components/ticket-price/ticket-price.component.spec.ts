import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { TicketPriceComponent } from './ticket-price.component';
import { AttendeeStatus, SponsorLevel } from '../../models/ticket-options.model';
import { DEFAULT_EVENT_DATE } from '../../services/ticket-pricing.service';

describe('TicketPriceComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TicketPriceComponent],
    }).compileComponents();
  });

  it('should display correct price for Student + Early Bird + Returning and no Free badge', () => {
    const fixture = TestBed.createComponent(TicketPriceComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    // Drive the form programmatically to avoid issues with [ngValue] in selects
    component.ticketForm.patchValue({
      status: AttendeeStatus.Student,
      purchaseDate: '2025-07-01',
      isReturningAttendee: true,
      groupSize: 1,
      sponsorLevel: SponsorLevel.None,
    });

    fixture.detectChanges();

    const priceEl: HTMLElement = fixture.debugElement.query(
      By.css('[data-testid="final-price"]')
    ).nativeElement;
    expect(priceEl.textContent?.trim()).toBe('113.40 €');

    const freeBadge = fixture.debugElement.query(By.css('[data-testid="free-badge"]'));
    expect(freeBadge).toBeNull();
  });
});
