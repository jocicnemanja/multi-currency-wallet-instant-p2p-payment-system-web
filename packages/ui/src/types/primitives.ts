export interface SelectOption<TValue extends string = string> {
  readonly value: TValue;
  readonly label: string;
}

export type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';
