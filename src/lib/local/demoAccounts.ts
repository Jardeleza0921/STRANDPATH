/**
 * Demonstration accounts for the static (GitHub Pages) build.
 *
 * A static site has no server, so these accounts live in the browser that
 * signs in and are created the first time their credentials are used. They are
 * published on purpose so the administrator and student areas can both be
 * opened on the live link. They protect nothing: any visitor can read this file
 * and sign in as the demo administrator. Real school accounts belong in the
 * optional Node server deployment.
 */

export interface DemoAccount {
  role: 'student' | 'admin';
  name: string;
  email: string;
  password: string;
  description: string;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    role: 'admin',
    name: 'STRANDPATH Demo Administrator',
    email: 'admin@strandpath.demo',
    password: 'admin12345',
    description: 'Administrator area: aggregate overview, questionnaire, analytics and settings.'
  },
  {
    role: 'student',
    name: 'STRANDPATH Demo Student',
    email: 'student@strandpath.demo',
    password: 'student12345',
    description: 'Student area: assessment, strand results and programme plan.'
  }
];

export function demoAccountFor(email: string, password: string): DemoAccount | undefined {
  return DEMO_ACCOUNTS.find((account) => account.email === email && account.password === password);
}
