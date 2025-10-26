import { Injectable } from '@angular/core';
import { AttendeeStatus, DateTier, SponsorLevel, TicketOptions } from '../models/ticket-options.model';

export interface PriceBreakdown {
  base: number;
  factor: number;
  net: number;
  vat: number;
  gross: number;
  dateTier: DateTier;
  isFree: boolean;
}

export const BASE_PRICE_EUR = 200;
export const VAT_RATE = 0.2;
export const EARLY_BIRD_MONTHS = 3;
export const LAST_MINUTE_DAYS = 7;
export const DEFAULT_EVENT_DATE = new Date('2025-11-20');

@Injectable({ providedIn: 'root' })
export class TicketPricingService {
  calculatePrice(options: TicketOptions): PriceBreakdown {
    const eventDate = options.eventDate ? new Date(options.eventDate) : DEFAULT_EVENT_DATE;
    const purchaseDate = new Date(options.purchaseDate);

    const isSponsorFree =
      options.sponsorLevel === SponsorLevel.Gold || options.sponsorLevel === SponsorLevel.Platinum;
    const isSpeaker = options.status === AttendeeStatus.Speaker;

    const dateTier = this.getDateTier(purchaseDate, eventDate);

    if (isSponsorFree || isSpeaker) {
      return {
        base: BASE_PRICE_EUR,
        factor: 0,
        net: 0,
        vat: 0,
        gross: 0,
        dateTier,
        isFree: true,
      };
    }

    let factor = 1;

    // Status
    switch (options.status) {
      case AttendeeStatus.Student:
        factor *= 0.7; // -30%
        break;
      case AttendeeStatus.JobSeeker:
        factor *= 0.8; // -20%
        break;
      case AttendeeStatus.Standard:
      default:
        factor *= 1; // 0%
        break;
    }

    // Date tier
    if (dateTier === DateTier.EarlyBird) {
      factor *= 0.75; // -25%
    } else if (dateTier === DateTier.LastMinute) {
      factor *= 1.15; // +15%
    }

    // Returning attendee
    if (options.isReturningAttendee) {
      factor *= 0.9; // -10%
    }

    // Group discount
    if (options.groupSize >= 5) {
      factor *= 0.95; // -5%
    }

    const net = this.round2(BASE_PRICE_EUR * factor);
    const gross = this.round2(net * (1 + VAT_RATE));
    const vat = this.round2(gross - net);

    return {
      base: BASE_PRICE_EUR,
      factor,
      net,
      vat,
      gross,
      dateTier,
      isFree: false,
    };
  }

  getDateTier(purchaseDate: Date, eventDate: Date): DateTier {
    const earlyBirdBoundary = this.addMonths(eventDate, -EARLY_BIRD_MONTHS);
    const lastMinuteBoundary = this.addDays(eventDate, -LAST_MINUTE_DAYS);

    if (purchaseDate <= earlyBirdBoundary) {
      return DateTier.EarlyBird;
    }
    if (purchaseDate > lastMinuteBoundary) {
      return DateTier.LastMinute;
    }
    return DateTier.Regular;
  }

  private addMonths(date: Date, months: number): Date {
    const d = new Date(date);
    d.setMonth(d.getMonth() + months);
    return d;
  }

  private addDays(date: Date, days: number): Date {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    return d;
  }

  private round2(n: number): number {
    return Math.round(n * 100) / 100;
  }
}
