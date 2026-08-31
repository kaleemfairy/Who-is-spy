import { Link } from 'react-router-dom';
import { EmptyState } from '../components/Bits';

export default function NotFound() {
  return (
    <div className="container section">
      <EmptyState
        icon="🧭"
        title="Page not found"
        action={
          <Link to="/" className="btn btn-primary">
            Back to home
          </Link>
        }
      >
        That link does not lead anywhere on ReMarket.
      </EmptyState>
    </div>
  );
}
