# Test Plan / Test Results

## Software Used
* xUnit (for testing)
* FluentAssertions (for simplifying assertion statements)
* Microsoft.AspNetCore.Mvc.Testing (for using Controllers in tests)

## General Test Setup
Most of the test files extend from the BaseTestClass which provides methods for setting up prerequisites for many tests. These prerequisites include creating classes that are necessary for many tests, and cleaning up the created classes after a test is completed.

## Account Tests
All account crud methods will be tested with valid data to make sure accounts are properly created, read, updated, and deleted.

Link is [here](./Tether2.0/TetherServerTests/AccountTests.cs)

* Get account data with valid id
* Authenticate account with valid token
* Create account with valid data
* Delete account with valid id
* Update account with valid data
* Get the current user using token

## Channel Tests
All channel crud methods will be tested with valid data to make sure channels are properly created, read, updated, and deleted.

Link is [here](./Tether2.0/TetherServerTests/ChannelTests.cs)

* Create channel with valid data
* Get channels for server using server id
* Update channel with valid data
* Delete channel with valid id

## Channel Message Tests
All channel message crud methods will be tested with valid data to make sure channel messages are properly created, read, updated, and deleted.

Link is [here](./Tether2.0/TetherServerTests/ChannelMessageTests.cs)

* Create message with valid data
* Get message by id with valid id
* Get messages for channel
* Update message with valid data
* Delete message with valid id

## Direct Message Tests
All direct message crud methods will be tested with valid data to make sure direct messages are properly created, read, updated, and deleted.

Link is [here](./Tether2.0/TetherServerTests/DirectMessageTests.cs)

* Create message with valid data
* Get message by id with valid id
* Get messages for thread with sender info
* Update message with valid data
* Delete message with valid id

## Direct Message Thread Tests
All direct message thread crud methods will be tested with valid data to make sure direct message threads are properly created, read, and deleted.

Link is [here](./Tether2.0/TetherServerTests/DirectMessageThreadTests.cs)

* Create thread with valid data
* Get thread by id with valid id
* Get threads for user with other participant info
* Delete thread with valid id

## Friend Request Tests
All friend request crud methods will be tested with valid data to make sure friend requests are properly created, read, and deleted.

Link is [here](./Tether2.0/TetherServerTests/FriendRequestTests.cs)

* Create friend request with valid data
* Get friend request by id with valid id
* Get friend requests for user
* Delete friend request with valid id

## Friendship Tests
All friendship crud methods will be tested with valid data to make sure friendships are properly created, read, updated, and deleted.

Link is [here](./Tether2.0/TetherServerTests/FriendshipTests.cs)

* Create friendship with valid data
* Get all friendships
* Get friendship by id with valid id
* Get friendships for user
* Update friendship with valid data
* Delete friendship with valid id

## Group Chat Tests
All group chat crud methods will be tested with valid data to make sure group chats are properly created, read, updated, and deleted.

Link is [here](./Tether2.0/TetherServerTests/GroupChatTests.cs)

* Get group chats for user with valid user id
* Create group chat with valid data
* Get group chat by id with valid id
* Update group chat with valid data
* Delete group chat with valid id

## Group Chat Member Tests
All group chat member crud methods will be tested with valid data to make sure group chat members are properly added, read, and removed.

Link is [here](./Tether2.0/TetherServerTests/GroupChatMemberTests.cs)

* Add member with valid data
* Get member by id with valid id
* Get members for group chat
* Get memberships for user
* Remove member with valid id

## Group Message Tests
All group message crud methods will be tested with valid data to make sure group messages are properly created, read, updated, and deleted.

Link is [here](./Tether2.0/TetherServerTests/GroupMessageTests.cs)

* Create message with valid data
* Get message by id with valid id
* Get messages for group chat
* Update message with valid data
* Delete message with valid id

## Server Tests
All server crud methods will be tested with valid data to make sure servers are properly created, read, updated, and deleted.

Link is [here](./Tether2.0/TetherServerTests/ServerTests.cs)

* Create server with valid data
* Get server by id with valid id
* Get servers for user with valid user id
* Get all servers
* Update server with valid data
* Delete server with valid id
* Search servers by name with valid query

## Server Member Tests
All server member crud methods will be tested with valid data to make sure server members are properly added, read, updated, and removed.

Link is [here](./Tether2.0/TetherServerTests/ServerMemberTests.cs)

* Add member with valid data
* Get member by id with valid id
* Get members for server
* Get memberships for account
* Update member with valid data
* Remove member with valid id

## Base Test Class
The BaseTestClass provides common setup and utility methods used across all test files to reduce code duplication and ensure consistent test environment setup.

Link is [here](./Tether2.0/TetherServerTests/BaseTestClass.cs)

The base test class includes:
* Common test database setup and teardown
* Helper methods for creating test data (accounts, servers, channels, etc.)
* Authentication token generation for testing protected endpoints
* HTTP client configuration for API testing
* Cleanup methods to ensure test isolation
