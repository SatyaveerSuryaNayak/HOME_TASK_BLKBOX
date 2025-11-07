import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

export async function validateDto<T extends object>(
  dtoClass: new () => T,
  plain: any,
): Promise<T> {
  const dto = plainToInstance(dtoClass, plain);
  const errors = await validate(dto);

  if (errors.length > 0) {
    const messages = errors
      .map((error) => Object.values(error.constraints || {}))
      .flat();
    throw new Error(messages.join(', '));
  }

  return dto;
}

