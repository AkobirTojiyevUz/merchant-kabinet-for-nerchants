import { Input, type InputProps } from 'antd';
import { phoneInputMask } from '../lib/format';

type Props = Omit<InputProps, 'value' | 'onChange'> & {
  value?: string;
  onChange?: (value: string) => void;
};

/** Uzbek phone field: always "+998 XX XXX XX XX", digits only. */
export function PhoneInput({ value, onChange, ...rest }: Props) {
  return (
    <Input
      inputMode="tel"
      autoComplete="tel"
      placeholder="+998 __ ___ __ __"
      {...rest}
      value={value ?? '+998 '}
      onChange={(e) => onChange?.(phoneInputMask(e.target.value))}
    />
  );
}
