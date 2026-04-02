import { relations } from "drizzle-orm";
import { account, session, user, verification } from "./auth";
import {
  charity,
  charityContribution,
  charityEvent,
  drawEntry,
  drawWinner,
  independentDonation,
  monthlyDraw,
  stablefordScore,
  subscriptionPayment,
  subscriptionPlan,
  userSubscription,
} from "./business";
import {
  courseHole,
  golfCourse,
  holeScore,
  leaderboardEntry,
  playerMembership,
  scorecard,
  teeBooking,
  teeTime,
  weeklyPool,
  weeklyPoolParticipant,
  weeklyPoolPick,
} from "./domain";

export const userRelations = relations(user, ({ many, one }) => ({
  accounts: many(account),
  sessions: many(session),
  memberships: many(playerMembership),
  bookings: many(teeBooking),
  scorecards: many(scorecard),
  leaderboardEntries: many(leaderboardEntry),
  poolParticipants: many(weeklyPoolParticipant),
  subscriptions: many(userSubscription),
  stablefordScores: many(stablefordScore),
  drawEntries: many(drawEntry),
  drawWinners: many(drawWinner),
  donations: many(independentDonation),
  contributions: many(charityContribution),
  payments: many(subscriptionPayment),
  homeCourse: one(golfCourse, {
    fields: [user.homeCourseId],
    references: [golfCourse.id],
  }),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, {
    fields: [session.userId],
    references: [user.id],
  }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, {
    fields: [account.userId],
    references: [user.id],
  }),
}));

export const verificationRelations = relations(verification, () => ({}));

export const golfCourseRelations = relations(golfCourse, ({ many }) => ({
  holes: many(courseHole),
  teeTimes: many(teeTime),
  memberships: many(playerMembership),
  scorecards: many(scorecard),
  leaderboardEntries: many(leaderboardEntry),
  poolPicks: many(weeklyPoolPick),
}));

export const courseHoleRelations = relations(courseHole, ({ one }) => ({
  course: one(golfCourse, {
    fields: [courseHole.courseId],
    references: [golfCourse.id],
  }),
}));

export const teeTimeRelations = relations(teeTime, ({ many, one }) => ({
  course: one(golfCourse, {
    fields: [teeTime.courseId],
    references: [golfCourse.id],
  }),
  bookings: many(teeBooking),
}));

export const teeBookingRelations = relations(teeBooking, ({ one }) => ({
  teeTime: one(teeTime, {
    fields: [teeBooking.teeTimeId],
    references: [teeTime.id],
  }),
  user: one(user, {
    fields: [teeBooking.userId],
    references: [user.id],
  }),
  scorecard: one(scorecard),
}));

export const membershipRelations = relations(playerMembership, ({ one }) => ({
  user: one(user, {
    fields: [playerMembership.userId],
    references: [user.id],
  }),
  course: one(golfCourse, {
    fields: [playerMembership.courseId],
    references: [golfCourse.id],
  }),
}));

export const scorecardRelations = relations(scorecard, ({ many, one }) => ({
  user: one(user, {
    fields: [scorecard.userId],
    references: [user.id],
  }),
  course: one(golfCourse, {
    fields: [scorecard.courseId],
    references: [golfCourse.id],
  }),
  booking: one(teeBooking, {
    fields: [scorecard.teeBookingId],
    references: [teeBooking.id],
  }),
  holes: many(holeScore),
  leaderboardEntries: many(leaderboardEntry),
}));

export const holeScoreRelations = relations(holeScore, ({ one }) => ({
  scorecard: one(scorecard, {
    fields: [holeScore.scorecardId],
    references: [scorecard.id],
  }),
}));

export const leaderboardEntryRelations = relations(leaderboardEntry, ({ one }) => ({
  course: one(golfCourse, {
    fields: [leaderboardEntry.courseId],
    references: [golfCourse.id],
  }),
  user: one(user, {
    fields: [leaderboardEntry.userId],
    references: [user.id],
  }),
  scorecard: one(scorecard, {
    fields: [leaderboardEntry.scorecardId],
    references: [scorecard.id],
  }),
}));

export const weeklyPoolRelations = relations(weeklyPool, ({ many }) => ({
  participants: many(weeklyPoolParticipant),
}));

export const weeklyPoolParticipantRelations = relations(
  weeklyPoolParticipant,
  ({ many, one }) => ({
    pool: one(weeklyPool, {
      fields: [weeklyPoolParticipant.poolId],
      references: [weeklyPool.id],
    }),
    user: one(user, {
      fields: [weeklyPoolParticipant.userId],
      references: [user.id],
    }),
    picks: many(weeklyPoolPick),
  }),
);

export const weeklyPoolPickRelations = relations(weeklyPoolPick, ({ one }) => ({
  participant: one(weeklyPoolParticipant, {
    fields: [weeklyPoolPick.participantId],
    references: [weeklyPoolParticipant.id],
  }),
  course: one(golfCourse, {
    fields: [weeklyPoolPick.courseId],
    references: [golfCourse.id],
  }),
}));

export const charityRelations = relations(charity, ({ many }) => ({
  events: many(charityEvent),
  subscriptions: many(userSubscription),
  contributions: many(charityContribution),
  donations: many(independentDonation),
}));

export const charityEventRelations = relations(charityEvent, ({ one }) => ({
  charity: one(charity, {
    fields: [charityEvent.charityId],
    references: [charity.id],
  }),
}));

export const subscriptionPlanRelations = relations(subscriptionPlan, ({ many }) => ({
  subscriptions: many(userSubscription),
}));

export const userSubscriptionRelations = relations(userSubscription, ({ many, one }) => ({
  user: one(user, {
    fields: [userSubscription.userId],
    references: [user.id],
  }),
  plan: one(subscriptionPlan, {
    fields: [userSubscription.planId],
    references: [subscriptionPlan.id],
  }),
  charity: one(charity, {
    fields: [userSubscription.charityId],
    references: [charity.id],
  }),
  payments: many(subscriptionPayment),
}));

export const subscriptionPaymentRelations = relations(subscriptionPayment, ({ many, one }) => ({
  subscription: one(userSubscription, {
    fields: [subscriptionPayment.subscriptionId],
    references: [userSubscription.id],
  }),
  user: one(user, {
    fields: [subscriptionPayment.userId],
    references: [user.id],
  }),
  contributions: many(charityContribution),
}));

export const charityContributionRelations = relations(charityContribution, ({ one }) => ({
  user: one(user, {
    fields: [charityContribution.userId],
    references: [user.id],
  }),
  charity: one(charity, {
    fields: [charityContribution.charityId],
    references: [charity.id],
  }),
  payment: one(subscriptionPayment, {
    fields: [charityContribution.subscriptionPaymentId],
    references: [subscriptionPayment.id],
  }),
}));

export const independentDonationRelations = relations(independentDonation, ({ one }) => ({
  user: one(user, {
    fields: [independentDonation.userId],
    references: [user.id],
  }),
  charity: one(charity, {
    fields: [independentDonation.charityId],
    references: [charity.id],
  }),
}));

export const stablefordScoreRelations = relations(stablefordScore, ({ one }) => ({
  user: one(user, {
    fields: [stablefordScore.userId],
    references: [user.id],
  }),
}));

export const monthlyDrawRelations = relations(monthlyDraw, ({ many, one }) => ({
  entries: many(drawEntry),
  winners: many(drawWinner),
  createdByUser: one(user, {
    fields: [monthlyDraw.createdBy],
    references: [user.id],
  }),
}));

export const drawEntryRelations = relations(drawEntry, ({ many, one }) => ({
  draw: one(monthlyDraw, {
    fields: [drawEntry.drawId],
    references: [monthlyDraw.id],
  }),
  user: one(user, {
    fields: [drawEntry.userId],
    references: [user.id],
  }),
  winners: many(drawWinner),
}));

export const drawWinnerRelations = relations(drawWinner, ({ one }) => ({
  draw: one(monthlyDraw, {
    fields: [drawWinner.drawId],
    references: [monthlyDraw.id],
  }),
  user: one(user, {
    fields: [drawWinner.userId],
    references: [user.id],
  }),
  entry: one(drawEntry, {
    fields: [drawWinner.entryId],
    references: [drawEntry.id],
  }),
  verifier: one(user, {
    fields: [drawWinner.verifiedBy],
    references: [user.id],
  }),
}));
