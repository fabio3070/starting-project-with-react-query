import { Link, Outlet, useNavigate, useParams } from 'react-router-dom';

import Header from '../Header.jsx';
import { useMutation, useQuery } from '@tanstack/react-query';
import { deleteEvent, fetchEvent, queryClient } from '../../utils/http.js';
import ErrorBlock from '../UI/ErrorBlock.jsx';

export default function EventDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const {data, isLoading, error} = useQuery({
    queryKey: ['event', {eventId: id}],
    queryFn: ({signal}) => fetchEvent({ id, signal }),
  });

  const { mutate: deleteMutation, isLoading: isDeleteLoading, error: deleteError} = useMutation({
    mutationFn: () => deleteEvent({ id }),
    onSuccess: () => {
      queryClient.invalidateQueries({queryKey: ['events']});
      navigate('/events');
    },
    onMutate: async () => {
      await queryClient.cancelQueries({queryKey: ['event', {eventId: id}]});
      const previousEvent = queryClient.getQueryData(['event', {eventId: id}]);
      
      queryClient.setQueryData(['event', {eventId: id}], data);
      

      return { previousEvent };
    },
    onError: (error, variables, context) => {
      queryClient.setQueryData(['event', {eventId: id}], context.previousEvent);
    },
  });

  function handleDelete() {
    deleteMutation();
  }

  if(isDeleteLoading) {
    return <p>Deleting...</p>
  }

  if(isLoading) {
    return <p>Loading...</p>
  }

  if(deleteError) {
    return <ErrorBlock title="Error" message={deleteError.message} />
  }

  if(error) {
    return <ErrorBlock title="Error" message={error.message} />
  }
  
  return (
    <>
      {data && !isDeleteLoading && (
        <>
          <Outlet />
          <Header>
            <Link to="/events" className="nav-item">
              View all Events
            </Link>
          </Header>
          <article id="event-details">
            <header>
              <h1>{data.title}</h1>
              <nav>
                <button onClick={handleDelete}>Delete</button>
                <Link to="edit">Edit</Link>
              </nav>
            </header>
            <div id="event-details-content">
              <img src={`http://localhost:3000/${data.image}`} alt="" />
              <div id="event-details-info">
                <div>
                  <p id="event-details-location">{data.location}</p>
                  <time dateTime={`Todo-DateT$Todo-Time`}>{data.date} @ {data.time}</time>
                </div>
                <p id="event-details-description">{data.description}</p>
              </div>
            </div>
          </article>
        </>
      )}
    </>
  )
}
