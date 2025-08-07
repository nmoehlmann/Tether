# Task 3: Development and Testing

## Section B
1. code including inheritance, polymorphism, and encapsulation:

* Inheritance can be seen throughout the .NET backend. All message class models such as the [ChannelMessage](./Tether2.0/Tether2.0/Models/ChannelMessage.cs), [DirectMessage](./Tether2.0/Tether2.0/Models/DirectMessage.cs), and [GroupMessage](./Tether2.0/Tether2.0/Models/GroupMessage.cs) have an extending subclass from their respective baseclass. Each one of these subclasses can be seen adding the Account class as the "Sender" object.

* Polymorphism has been mostly avoided in this application in favor of verbose function and method names. However an example of polymorphism is within the [FriendshipsService.cs](./Tether2.0/Tether2.0/Services/FriendshipsService.cs#L15-L32) file in the .NET backend. The CreateFriendship method has two overloads - one that accepts a Friendship object, and another that accepts individual user IDs, demonstrating method overloading polymorphism.

* Encapsulation can be seen in the .NET backend along with the React frontend. Every reusable object has its own class model within the [models folder](./Tether2.0/Tether2.0/Models/). Most of those class models have a respective service file for business logic in the [services folder](./Tether2.0/Tether2.0/Services/). You will notice also that in the .NET server, each service has its own repository file located in the [repositories folder](./Tether2.0/Tether2.0/Repositories/) because of postgres SQL logic. The entire backend also uses dependency injection through the [Program.cs](./Tether2.0/Tether2.0/Program.cs) file, which is another form of encapsulation in this application.

2. search functionality with multiple row results and displays:

* This application provides global search functionality that allows users to search for servers, groupchats, and friends. A list of results is displayed, and each row result can be clicked on to navigate to the corresponding server, groupchat, or direct-message-thread for friends. This feature is provided through the [GlobalSearch.jsx](./TetherClient/tether_client/src/components/GlobalSearch.jsx) file rendered by the [Layout.jsx](./TetherClient/tether_client/src/pages/Layout.jsx) page.

* Other search functions exist within the server, groupchat, and friends browser modals.

3. a database component with the functionality to securely add, modify, and delete the data:

* Numerous forms of secure CRUD operations are demonstrated in the .NET API. A single example is the [AccountsController](./Tether2.0/Tether2.0/Controllers/AccountsController.cs). This file includes endpoints for adding, modifying, getting, and deleting accounts. Flow for any CRUD operation is as follows: AccountsController -> AccountsService -> AccountsRepository -> PostgresDB.