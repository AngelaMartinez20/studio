'use server';

/**
 * @fileOverview A flow that suggests new tasks based on user's past behavior.
 *
 * - suggestNewTask - A function that suggests a new task.
 * - SuggestNewTaskInput - The input type for the suggestNewTask function.
 * - SuggestNewTaskOutput - The return type for the suggestNewTask function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestNewTaskInputSchema = z.object({
  pastTasks: z
    .array(z.string())
    .describe('A list of the user\'s past tasks.'),
});
export type SuggestNewTaskInput = z.infer<typeof SuggestNewTaskInputSchema>;

const SuggestNewTaskOutputSchema = z.object({
  suggestedTask: z
    .string()
    .describe('A new task suggested for the user.'),
});
export type SuggestNewTaskOutput = z.infer<typeof SuggestNewTaskOutputSchema>;

export async function suggestNewTask(input: SuggestNewTaskInput): Promise<SuggestNewTaskOutput> {
  return suggestNewTaskFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestNewTaskPrompt',
  input: {schema: SuggestNewTaskInputSchema},
  output: {schema: SuggestNewTaskOutputSchema},
  prompt: `You are a personal assistant that suggests new tasks for the user based on their past tasks.

  Past tasks: {{#each pastTasks}}{{{this}}}\n{{/each}}

  Suggest a new task for the user. Make sure the task is not too similar to the past tasks.
  Do not include any extra explanation, just return the task name.
  `,
});

const suggestNewTaskFlow = ai.defineFlow(
  {
    name: 'suggestNewTaskFlow',
    inputSchema: SuggestNewTaskInputSchema,
    outputSchema: SuggestNewTaskOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
