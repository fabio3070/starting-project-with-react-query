# TanStack query study case

Tanstack doesn’t send HTTP Requests, it manages them, the data, loading, errors and optimizes cache and bundle sizes for better performance. This project serves as a way to study and interact with every method inside the package.


## TanStack Query Props
`staleTime`
* We set this property with an integer in milliseconds.
* It controls how long the data is considered fresh before the component performs a refetch to keep data updated.
    * Example: If we set **staleTime = 5000**, when the component first renders it will fetch the data. If we re-render after 5 seconds or more, it will fetch again. If we re-render before the 5000 ms mark, it won’t refetch, it will keep using the cached data.
* Default: 0
* In case of a request error, TanStack uses the stale cache as a fallback, ensuring that some data is still displayed.
`gcTime` (Garbage Collection Time)
* This defines how long TanStack keeps data in cache before it’s garbage-collected (deleted).
* Default: 5 minutes.

## Search Terms
* When filtering events through a search box, you can include the search term in the queryKey.
    ```javascript
    queryKey: ['events', {searchTerm: searchElement}]
    ```
* This way, results are cached per search term. If the same term is searched again later, TanStack will use the cached results (respecting the defined staleTime).

## Signal
* We pass a signal key in the query function’s arguments:
    ```
    queryFn: ({signal}) => fetchEvents({searchTerm: searchElement, signal})
    ```
* TanStack recognizes the signal object and uses it to manage fetch cancellations (it works like an AbortSignal).
* The Fetch API natively supports signal, which helps optimize the first request, avoiding duplicate fetches on component re-renders if the cached keys haven’t changed (and within the staleTime window):
    ```
    const response = await fetch(url, { signal: signal });
    ```

## Protecting the Query from Running on Every Mount
* To prevent multiple unnecessary API calls on initial renders, we can disable queries when needed.
* In this case, for the SearchEvents component, there’s no need to fetch immediately since the user hasn’t typed anything yet.
* We use the prop:
    ```
    enabled: !!searchElement
    ```
* This ensures the query only runs when searchElement exists and is not undefined (truthy).
* We also use the isLoading prop instead of isPending, because isLoading respects when the component is disabled and won’t display a loading state unnecessarily.

## Changing Data (Mutations)
* We use useMutation for HTTP POST requests.
* We store the useMutation method in a variable (usually mutate), and pass the data we want to send to the API when calling mutate(data):
    ```
    const { mutate, isPending, isError, error } = useMutation({
        mutationFn: createNewEvent,
        onSuccess: () => {
            queryClient.invalidateQueries({queryKey: ['events']});
            navigate('/events');
        }
  });

    function handleSubmit(formData) {
        mutate({event:formData});
    }
    ```

## Tag Invalidation
* We can use the onSuccess callback to invalidate cache keys, forcing TanStack to refetch data for those keys.
* To do this, we need to create a shared queryClient object, so it can be imported and used in any component.
* When we invalidate a key, TanStack automatically refetches the data associated with that key the next time that component is rendered:
    ```
    queryClient.invalidateQueries({queryKey: ['events']})
    ```

## Using Mutation to Update a Cached Entry
* We use a mutation for the HTTP PUT method to update an event.
* The mutation sends the new data, and TanStack updates the cached query entry for that event.

## Optimistic updating:
* Instead of invalidating the cached event key, we can directly update the cached data (for instant UI feedback).
* We use:
    * queryClient.setQueryData(key, newData) → updates the cache for that key.
    * queryClient.cancelQueries(key) → cancels any ongoing requests for that key.
* If the request fails, we must restore the previous data.
* In the onMutate phase (before the mutation runs), we:
    * Store the current data in a variable like previousData:
    ```
    await queryClient.cancelQueries({queryKey: ['event', {eventId: id}]});
    ```
    ```
    const previousEvent = queryClient.getQueryData(['event', {eventId: id}]);
    ```
    * Optimistically update the cache with the new data:
    ```
    queryClient.setQueryData(['event', {eventId: id}], data);
    ```

* In the onError callback, if the request fails, we restore the cached data using previousData.
    ```
    onError: (error, variables, context) => {
        queryClient.setQueryData(['event', {eventId: id}], context.previousEvent);
    },
    ```

* Finally, in the onSettled callback, we confirm the data is synced between the backend and frontend by calling invalidateQueries.