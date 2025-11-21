import { inject, Injectable } from '@angular/core';
import {
  AttendeeStatus,
  DateTier,
  SponsorLevel,
  TicketOptions,
} from '../models/ticket-options.model';
import { DEFAULT_EVENT_DATE, TicketPricingService } from './ticket-pricing.service';

@Injectable({ providedIn: 'root' })
export class TicketMessageService {
  private readonly pricing = inject(TicketPricingService);

  getMessage(options: TicketOptions): string {
    const eventDate = options.eventDate ? new Date(options.eventDate) : DEFAULT_EVENT_DATE;
    const purchaseDate = new Date(options.purchaseDate);

    const dateTier = this.pricing.getDateTier(purchaseDate, eventDate);
    const isEarlyBird = dateTier === DateTier.EarlyBird;
    const isLastMinute = dateTier === DateTier.LastMinute;
    const isStudent = options.status === AttendeeStatus.Student;
    const isJobSeeker = options.status === AttendeeStatus.JobSeeker;
    const isReturning = options.isReturningAttendee;
    const groupSize = options.groupSize;
    const sponsor = options.sponsorLevel;

    const parts: string[] = [];

    // 1. Status
    if (isStudent) parts.push('🎓 Student');
    if (isJobSeeker) parts.push('🔍 Job Seeker');

    // 2. Returning
    if (isReturning) parts.push('💖 Returning');

    // 3. Sponsor
    if (sponsor !== SponsorLevel.None) parts.push('💼 Sponsored');

    // 4. Purchase date
    if (isEarlyBird) parts.push('🚀 Early Bird');
    if (isLastMinute) parts.push('⏰ Last-minute');

    // 5. Group size
    if (groupSize >= 5) parts.push(`👥 Group x${groupSize}`);

    if (parts.length === 0) parts.push('✅ Standard');

    return parts.join(' | ');
  }
}
