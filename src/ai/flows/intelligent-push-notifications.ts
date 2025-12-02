'use server';

/**
 * @fileOverview Implements a Genkit flow for intelligent push notifications for task reminders.
 *
 * - `sendIntelligentPushNotification`: Sends a push notification based on AI-predicted user engagement.
 * - `IntelligentPushNotificationInput`: Input type for the `sendIntelligentPushNotification` function.
 * - `IntelligentPushNotificationOutput`: Output type for the `sendIntelligentPushNotification` function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const IntelligentPushNotificationInputSchema = z.object({
  taskId: z.string().describe('The ID of the task.'),
  taskTitle: z.string().describe('The title of the task.'),
  taskDescription: z.string().describe('A detailed description of the task.'),
  userEngagementHistory: z.string().describe('The user engagement history.'),
});

export type IntelligentPushNotificationInput = z.infer<typeof IntelligentPushNotificationInputSchema>;

const IntelligentPushNotificationOutputSchema = z.object({
  shouldSendNotification: z.boolean().describe('Whether a push notification should be sent.'),
  reason: z.string().describe('The AI\'s reasoning for the notification decision.'),
});

export type IntelligentPushNotificationOutput = z.infer<typeof IntelligentPushNotificationOutputSchema>;

export async function sendIntelligentPushNotification(
  input: IntelligentPushNotificationInput
): Promise<IntelligentPushNotificationOutput> {
  return intelligentPushNotificationFlow(input);
}

const intelligentPushNotificationPrompt = ai.definePrompt({
  name: 'intelligentPushNotificationPrompt',
  input: {schema: IntelligentPushNotificationInputSchema},
  output: {schema: IntelligentPushNotificationOutputSchema},
  prompt: `You are an AI assistant that determines when to send push notifications to users based on their task and engagement history.

  Given the following information, decide whether to send a push notification to the user.

  Task ID: {{{taskId}}}
  Task Title: {{{taskTitle}}}
  Task Description: {{{taskDescription}}}
  User Engagement History: {{{userEngagementHistory}}}

  Consider the user's past behavior, the task's importance, and the likelihood that a notification will prompt action.

  Return a boolean value for shouldSendNotification, and provide a brief explanation for your decision in the reason field.
  If the engagement history shows that the notification is too frequent, then make sure to set the value to false.
  If the task is highly important and due soon, then make sure to set the value to true.
  If the user has been ignoring previous notifications for the same task, then make sure to set the value to false.
  `,
});

const intelligentPushNotificationFlow = ai.defineFlow(
  {
    name: 'intelligentPushNotificationFlow',
    inputSchema: IntelligentPushNotificationInputSchema,
    outputSchema: IntelligentPushNotificationOutputSchema,
  },
  async input => {
    const {output} = await intelligentPushNotificationPrompt(input);
    return output!;
  }
);
