import { useSearchParams } from 'react-router-dom';

// The top bar search box keeps its text in the URL (?q=). List pages read it here.
export default function useQuery() {
  const [params] = useSearchParams();
  return (params.get('q') || '').trim().toLowerCase();
}
