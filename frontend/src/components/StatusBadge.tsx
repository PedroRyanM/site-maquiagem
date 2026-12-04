import type { OrderStatus } from '../types/api';
import { STATUS_LABEL } from '../utils/format';

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`badge badge--${status.toLowerCase()}`}>{STATUS_LABEL[status]}</span>;
}
