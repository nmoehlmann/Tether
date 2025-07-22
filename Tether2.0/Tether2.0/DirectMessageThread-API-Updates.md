# DirectMessageThread API Updates

## Overview
The DirectMessageThread API has been updated to include participant account information when retrieving threads for a user. This makes it easier for clients to display who they are chatting with without making additional API calls.

## Changes Made

### 1. New Model Class
- **`DirectMessageThreadWithParticipant`**: Extends `DirectMessageThread` and adds an `OtherParticipant` property containing the account information of the other user in the conversation.

### 2. Updated Repository Method
- **`GetThreadsForUser(int userId)`**: Now returns `IEnumerable<DirectMessageThreadWithParticipant>` instead of `IEnumerable<DirectMessageThread>`
- The SQL query joins with the accounts table to fetch participant information
- Password field is excluded for security

### 3. Updated API Endpoints
- **GET `/api/directmessagethreads/user/{userId}`**: Now returns `DirectMessageThreadWithParticipant[]` with other participant info
- All endpoints now require JWT authentication
- Users can only access threads they are part of

## API Response Examples

### Before (Old Format)
```json
[
  {
    "id": 1,
    "userOneId": 123,
    "userTwoId": 456
  }
]
```

### After (New Format)
```json
[
  {
    "id": 1,
    "userOneId": 123,
    "userTwoId": 456,
    "otherParticipant": {
      "id": 456,
      "name": "John Doe",
      "username": "johndoe",
      "email": "john@example.com",
      "birthday": "1990-01-01",
      "password": null
    }
  }
]
```

## Security Features
- All endpoints require JWT authentication
- Users can only access their own threads
- Password fields are never included in responses
- Proper authorization checks prevent unauthorized access

## Frontend Usage

### React/JavaScript Example
```javascript
// Get user's direct message threads with participant info
const getDirectMessageThreads = async (userId, authToken) => {
  const response = await fetch(`/api/directmessagethreads/user/${userId}`, {
    headers: {
      'Authorization': `Bearer ${authToken}`,
      'Content-Type': 'application/json'
    }
  });
  
  if (response.ok) {
    const threads = await response.json();
    // threads now include otherParticipant information
    threads.forEach(thread => {
      console.log(`Chat with: ${thread.otherParticipant.name} (@${thread.otherParticipant.username})`);
    });
    return threads;
  }
  throw new Error('Failed to fetch threads');
};
```

## Migration Notes
- The `/user/{userId}` endpoint response format has changed
- Update frontend code to expect `DirectMessageThreadWithParticipant` objects
- Ensure authentication tokens are included in all requests
- Other endpoints (`GET /{id}`, `POST`, `DELETE`) remain unchanged in response format but now require authentication