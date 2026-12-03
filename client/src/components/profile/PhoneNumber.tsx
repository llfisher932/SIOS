// Server stores 10 digits; show them as (555) 123-4567.
// eslint-disable-next-line react-refresh/only-export-components
export const formatPhone = (digits: string) =>
  digits.length === 10 ? `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}` : digits;

const PhoneNumber = ({ digits }: { digits: string }) => <>{formatPhone(digits)}</>;

export default PhoneNumber;
