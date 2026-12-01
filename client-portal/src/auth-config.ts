// Generated from --login and --signup. How people sign in to this portal.
export type LoginMode = 'username' | 'email';
export type Provider = 'github' | 'gitlab';
export type ResetMode = 'off' | 'admin' | 'email';
export const authConfig: {login: LoginMode; signup: boolean; connect: Provider[]; reset: ResetMode; signinWith: Provider[]} = {login: 'email', signup: true, connect: [], reset: 'email', signinWith: []};
