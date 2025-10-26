// Models and enums for ticket pricing

export enum AttendeeStatus {
  Standard = 'Standard',
  Student = 'Student',
  JobSeeker = 'JobSeeker',
  Speaker = 'Speaker'
}

export enum SponsorLevel {
  None = 'None',
  Silver = 'Silver',
  Gold = 'Gold',
  Platinum = 'Platinum'
}

export interface TicketOptions {
  status: AttendeeStatus;
  purchaseDate: Date | string;
  isReturningAttendee: boolean;
  groupSize: number;
  sponsorLevel: SponsorLevel;
  eventDate?: Date | string; // Optional, defaults to service constant if not provided
}

export enum DateTier {
  EarlyBird = 'EarlyBird',
  Regular = 'Regular',
  LastMinute = 'LastMinute'
}
