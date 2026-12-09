export const STAGES = [
  ["DISCOVERED", "Discovered"], ["SAVED", "Saved"], ["APPLIED", "Applied"], ["REFERRAL_REQUESTED", "Referral requested"],
  ["RECRUITER_CONTACTED", "Recruiter contacted"], ["INTERVIEW_SCHEDULED", "Interview scheduled"], ["REJECTED", "Rejected"], ["OFFER", "Offer"], ["ARCHIVED", "Archived"],
] as const;

/** Stages that mean you already applied; these jobs are hidden from search. */
export const APPLIED_STAGES = ["APPLIED", "REFERRAL_REQUESTED", "RECRUITER_CONTACTED", "INTERVIEW_SCHEDULED", "REJECTED", "OFFER"] as const;
