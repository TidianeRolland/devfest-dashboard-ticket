import { ChangeDetectionStrategy, Component, computed, inject, Signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AttendeeStatus, SponsorLevel, TicketOptions } from '../../models/ticket-options.model';
import { PriceBreakdown, TicketPricingService } from '../../services/ticket-pricing.service';
import { TicketMessageService } from '../../services/ticket-message.service';
import { toSignal } from '@angular/core/rxjs-interop';
import { map, debounceTime, distinctUntilChanged, Observable } from 'rxjs';

interface TicketForm {
  status: FormControl<AttendeeStatus>;
  purchaseDate: FormControl<Date>;
  isReturningAttendee: FormControl<boolean>;
  groupSize: FormControl<number>;
  sponsorLevel: FormControl<SponsorLevel>;
}

@Component({
  selector: 'app-ticket-price',
  imports: [ReactiveFormsModule, CurrencyPipe],
  templateUrl: './ticket-price.component.html',
  styleUrl: './ticket-price.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TicketPriceComponent {
  private readonly pricingService = inject(TicketPricingService);
  private readonly messageService = inject(TicketMessageService);

  readonly AttendeeStatus = AttendeeStatus;
  readonly SponsorLevel = SponsorLevel;

  readonly ticketForm = new FormGroup<TicketForm>({
    status: new FormControl<AttendeeStatus>(AttendeeStatus.Standard, {
      validators: [Validators.required],
      nonNullable: true,
    }),
    purchaseDate: new FormControl<Date>(new Date(), {
      validators: [Validators.required],
      nonNullable: true,
    }),
    isReturningAttendee: new FormControl<boolean>(false, {
      nonNullable: true,
    }),
    groupSize: new FormControl<number>(1, {
      validators: [Validators.required, Validators.min(1)],
      nonNullable: true,
    }),
    sponsorLevel: new FormControl<SponsorLevel>(SponsorLevel.None, {
      validators: [Validators.required],
      nonNullable: true,
    }),
  });

  private ticketFormValueChanges$: Observable<TicketOptions> = this.ticketForm.valueChanges.pipe(
    debounceTime(300),
    distinctUntilChanged((prev, curr) => JSON.stringify(prev) === JSON.stringify(curr)),
    // Map to strongly typed form value
    map(() => this.ticketForm.getRawValue() satisfies TicketOptions),
  );

  // Convert form changes to a signal
  readonly ticketOptions: Signal<TicketOptions> = toSignal(this.ticketFormValueChanges$, {
    initialValue: this.ticketForm.getRawValue(),
  });

  readonly breakdown = computed<PriceBreakdown>(() =>
    this.pricingService.calculatePrice(this.ticketOptions())
  );

  readonly message = computed<string>(() => this.messageService.getMessage(this.ticketOptions()));
}
