// add a plain class to what stylex.props gives
export const cx = (p: object, c: string) => ({ ...p, className: (((p as { className?: string }).className || '') + ' ' + c).trim() });
