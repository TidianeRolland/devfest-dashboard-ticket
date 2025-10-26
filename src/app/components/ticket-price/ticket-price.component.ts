import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AttendeeStatus, SponsorLevel, TicketOptions } from '../../models/ticket-options.model';
import { PriceBreakdown, TicketPricingService } from '../../services/ticket-pricing.service';
import { toSignal } from '@angular/core/rxjs-interop';
import { EuroPipe } from '../../pipes/euro.pipe';

@Component({
  selector: 'app-ticket-price',
  imports: [CommonModule, ReactiveFormsModule, EuroPipe],
  templateUrl: './ticket-price.component.html',
  styleUrl: './ticket-price.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TicketPriceComponent {
  private readonly fb = inject(FormBuilder);
  private readonly pricing = inject(TicketPricingService);

  readonly AttendeeStatus = AttendeeStatus;
  readonly SponsorLevel = SponsorLevel;

  readonly form = this.fb.nonNullable.group({
    status: this.fb.nonNullable.control(AttendeeStatus.Standard, { validators: [Validators.required] }),
    purchaseDate: this.fb.nonNullable.control(this.todayISO(), { validators: [Validators.required] }),
    isReturningAttendee: this.fb.nonNullable.control(false),
    groupSize: this.fb.nonNullable.control(1, { validators: [Validators.required, Validators.min(1)] }),
    sponsorLevel: this.fb.nonNullable.control(SponsorLevel.None, { validators: [Validators.required] }),
  });

  // Observe form state as a signal and derive options + pricing via computed
  readonly formValueChange = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });

  // Clear mapping from form to domain options
  readonly ticketOptions = computed<TicketOptions>(() => {
    // Establish reactive dependency
    this.formValueChange();
    // Read strongly typed non-nullable value
    const { status, purchaseDate, isReturningAttendee, groupSize, sponsorLevel } = this.form.getRawValue();
    return { status, purchaseDate, isReturningAttendee, groupSize, sponsorLevel };
  });

  readonly breakdown = computed<PriceBreakdown>(() => this.pricing.calculatePrice(this.ticketOptions()));

  // Signals exposed for template usage
  readonly isFree = computed(() => this.breakdown().isFree);
  readonly finalGross = computed(() => this.breakdown().gross);

  private todayISO(): string {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }
}
