import {  useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchEvents } from '../../utils/http.js';
import EventItem from './EventItem.jsx';
import LoadingIndicator from '../UI/LoadingIndicator.jsx';
import ErrorBlock from '../UI/ErrorBlock.jsx';

export default function FindEventSection() {
  const searchElementRef = useRef();
  const [searchElement, setSearchElement] = useState();

  const {data, isLoading, error} = useQuery({
    queryKey: ['events', {searchTerm: searchElement}],
    queryFn: ({signal}) => fetchEvents({searchTerm: searchElement, signal}),
    enabled: !!searchElement
  })

  function handleSubmit(event) {
    event.preventDefault();
    console.log(searchElementRef.current.value);
    setSearchElement(searchElementRef.current.value);
  }

  let content = <p>Please enter a search term and to find events.</p>;

  if(isLoading) {
    content = <LoadingIndicator />;
  }

  if(error) {
    content = <ErrorBlock title="An error occurred" message="Failed to fetch events" />;
  }

  if(data) {
    content = (
      <ul className="events-list">
        {data.map((event) => (
          <li key={event.id}>
            <EventItem event={event} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section className="content-section" id="all-events-section">
      <header>
        <h2>Find your next event!</h2>
        <form onSubmit={handleSubmit} id="search-form">
          <input
            type="search"
            placeholder="Search events"
            ref={searchElementRef}
          />
          <button>Search</button>
        </form>
      </header>
      {content}
    </section>
  );
}
