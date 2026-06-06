export type Action = 'cooperate' | 'defect' | 'random';
export type ConcreteAction = 'cooperate' | 'defect';

export interface DefaultRule {
  id: string;
  type: 'default';
  action: Action;
}

export interface IfPartnerPlaysRule {
  id: string;
  type: 'if_partner_plays';
  partnerAction: ConcreteAction;
  consecutiveTimes: number;
  responseAction: Action;
  responseRounds: number;
}

export interface EveryNTurnsRule {
  id: string;
  type: 'every_n_turns';
  n: number;
  responseAction: Action;
  responseRounds: number;
}

export type Outcome = 'CC' | 'CD' | 'DC' | 'DD';

export interface LastOutcomeRule {
  id: string;
  type: 'last_outcome';
  outcome: Outcome;
  responseAction: Action;
  responseRounds: number;
}

export type ConditionalRule = IfPartnerPlaysRule | EveryNTurnsRule | LastOutcomeRule;
export type Rule = DefaultRule | ConditionalRule;

export interface Strategy {
  id: string;
  name: string;
  color: string;
  percentage: number;
  rules: Rule[];
}

export interface GenerationSnapshot {
  generation: number;
  populations: Record<string, number>;
}
