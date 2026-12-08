import { useParams } from 'react-router-dom';

export default function Display() {
  const { code } = useParams();
  return <div className="p-8 text-xl">Menu display for {code} (coming soon)</div>;
}
