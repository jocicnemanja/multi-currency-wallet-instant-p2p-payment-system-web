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
