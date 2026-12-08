import { NotFoundView } from '@/components/layout/NotFoundView';
import { Illustration } from '@/components/ui/Illustration';

/** Unknown routes (see [...missing]) and unknown order or product ids, inside the shell. */
export default function AdminNotFound() {
  return <NotFoundView illustration={<Illustration name="empty" height={120} />} />;
}
