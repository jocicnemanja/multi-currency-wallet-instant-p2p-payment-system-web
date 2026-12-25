export interface SelectOption<TValue extends string = string> {
  readonly value: TValue;
  readonly label: string;
}

export type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

export interface DtoMapper<
  TDto,
  TDomain,
  TCreateInput = never,
  TCreateDto = never,
  TUpdateInput = never,
  TUpdateDto = never,
> {
  fromDto(dto: TDto): TDomain;
  toCreateDto(input: TCreateInput): TCreateDto;
  toUpdateDto(input: TUpdateInput): TUpdateDto;
}
