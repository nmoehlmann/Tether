# Task 3: Development and Testing

## Section A
1. clone the project to the IDE:
* Has been done as you can see

2. commit with a message and push when you complete each of the tasks listed below:
* Has also been done as you can see in the branch history link further down in this section

3. submit a copy of the GitLab repo URL and copy of repo branch history retrieved from repo, which must include commit messages and dates:
- **GitLab Repo URL**: [link to repo](https://gitlab.com/wgu-gitlab-environment/student-repos/nathan.moehlmann/d424-software-engineering-capstone/-/tree/working?ref_type=heads)
- **GitLab repo branch history**: [link to repo branch history](https://gitlab.com/wgu-gitlab-environment/student-repos/nathan.moehlmann/d424-software-engineering-capstone/-/network/working?ref_type=heads). They are also organized in the rest of this README file below.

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

4. ability to generate reports with multiple columns, multiple rows, date-time stamps, and title

* When a user visits a server the generate report button will be displayed if that user has either moderator or admin privileges. The report displays all server members, their date when joining the server, and a count of all messages they posted on the server. Above the individual user records is a general report on the server including a title, generated date, name of server, server id, and count of total server members. The [ReportsModal](./TetherClient/tether_client/src/components/ReportsModal.jsx) is here.

5. validation functionality

* Validation exists everywhere in this application. One of the many examples of this is in the [login component](./TetherClient/tether_client/src/components/Login.jsx) that validates a user's credentials.

6. industry-appropriate security features

* JWT tokens are used to authenticate and authorize users [here](./Tether2.0/Tether2.0/Services/JwtService.cs). CORS is configured appropriately to only allow trusted domains [here](./Tether2.0/Tether2.0/Program.cs#L127-L146). SQL injection is prevented by using injected parameters instead of using raw query in every repository file in the .NET backend. HTTPS and SSL is enforced using Let's Encrypt and Certbot. HTTP is redirected to HTTPS [here](./Tether2.0/Tether2.0/Program.cs#L324)

7. design elements that make the application scalable

* The best examples of scalability in this application is the overall design pattern and dependency injection in the backend. The design pattern includes separating responsibilities into folders such as services and repositories that can be seen in both the frontend and backend. Dependency injection allows new services to be easily implemented and used in the .NET backend.

8. a user-friendly, functional GUI

* The best demonstration for having a user-friendly and functional GUI is the fact that this application is a SPA that conditionally renders most of its content.

* The navigation is easily seen and interactable from anywhere in the app. [See navigation](./TetherClient/tether_client/src/pages/Layout.jsx)

* Most functions in the frontend feature state management such as error and loading states. [See an example of state management](./TetherClient/tether_client/src/components/Login.jsx)

* Before content is loaded, a loading spinner is visible indicating that content is being loaded. [See loading spinner component](./TetherClient/tether_client/src/components/LogoLoadingSpinner.jsx)

## Section C

1. a design document including a class diagram and design diagram

* The class diagram was created using plantUML. The [TetherModelsClassDiagram.puml](./TetherModelsClassDiagram.puml) file uses simple UML class diagram syntax to map the relationships and properties of each core class used in Tether. It was exported to generate an svg image as shown below.

![Class Diagram](./diagrams/TetherModelsClassDiagram.svg)

* The design diagrams were created using Figma because creating a design document is a lot more challenging than a class document. Multiple Figma diagrams illustrate Tether's complex design.

* A high-level design diagram illustrating the general flow of Tether's technology stack.

![High-Level Diagram](./diagrams/High_Level.png)

* A diagram showing the way Tether authenticates users.

![Auth-Flow Diagram](./diagrams/Auth_Flow.png)

* A diagram showing the way Tether's .NET server uses SignalR to handle real-time chat messaging and state.

![SignalR Diagram](./diagrams/SignalR_Messaging.png)

* A diagram showing how the simple-peer WebRTC server allows users to engage in real-time voice and video chat.

![WebRTC simple-peer diagram](./diagrams/Video.png)

2. a link to where the web app is hosted with HTML code (if applicable)

* The application is hosted in an AWS EC2 instance. The domain is [https://tether-nm.com](https://tether-nm.com)

3. link to the GitLab repository of the code including the version included in this submission

* A link to the repository [here](https://gitlab.com/wgu-gitlab-environment/student-repos/nathan.moehlmann/d424-software-engineering-capstone/-/tree/working?ref_type=heads)

4. user guide for setting up and running the application for maintenance purposes

* The guide for setup and maintenance of the Tether application can be found [here](./SETUP&MAINTENANCE.md) or within the same directory as this file.

5. user guide for running the application from a user perspective

* The user guide is [here](./USER_GUIDE.md). Or just look in the same directory for USER_GUIDE.md.

## Section D
The tests I made are a combination of unit and integration tests. The unit tests use valid data to test each CRUD (create, read, update, delete) method of each class. Integration tests are used to test separate classes together. I tried my best to follow the AAA test pattern (Arrange-Act-Assert) so that each test is scalable and easy to read.

* Arrange: Typically there are prerequisites for testing. Anything necessary for testing is created in this step.
* Act: This is where the actual test takes place. Most of the tests in this application will perform a HTTP GET or POST request in this step.
* Assert: After the main test logic is executed, this step makes sure resulting data is valid and as expected.

1. a test plan for a unit test, including screenshots

* The test plan is in a markdown file [here](./TEST_PLAN.md), or you can find it in the same directory as this file called "TEST_PLAN.md".

* The following are screenshots of the AccountTests unit tests functions.

![get_account](./screenshots/image-1.png)

![authenticate_account](./screenshots/image-2.png)

![create_account](./screenshots/image-3.png)

![delete_account](./screenshots/image-4.png)

![update_account](./screenshots/image-5.png)

![get_current_user](./screenshots/image-6.png)

2. unit test scripts.

* The unit tests can all be found within the [server tests directory](./Tether2.0/TetherServerTests/)

3. the results of the unit tests based on the provided test plan, including screenshots.

* All unit tests passed the assertions listed in the [test plan](./TEST_PLAN.md).

* Below is a screenshot of the results ran through the Visual Studio Test Explorer.

![test_results](./screenshots/image-7.png)

4. summaries of changes resulting from completed tests

* Most of the changes I've made from completed tests were made before I created the frontend. I made the backend REST API before creating a client that could make HTTP requests to it. Because I had no frontend, I used the unit tests to make requests to the backend to test if it worked.

* One of the problems I came across when testing was the lack of clean up after completion. When testing repeatedly, many test accounts, servers, and the like would be left cluttering up the database. I fixed this by adding a "finally" function block at the end of the "try, catch" statement that cleans up all the tests. Below is a screenshot of the CleanupAsync function reused in most the tests within the finally code block.

![cleanup_function](./screenshots/image-8.png)

* Another issue I noticed when testing was authorization not being provided properly, or not being required when appropriate. Every test extends from the [BaseTestClass](./Tether2.0/TetherServerTests/BaseTestClass.cs) which provides reusable methods. A few of these methods provide authenticated accounts which can be seen in the following screenshots.

<b>CreateAuthenticatedUser:</b> This method uses helper functions to return an authenticated users id and bearer token.

![create_auth_user](./screenshots/image-9.png)

<b>CreateAccount:</b> This method is a helper method that creates an account.

![create_account](./screenshots/image-10.png)

<b>Authenticate:</b> This method is a helper method that returns the bearer token for a user. This is necessary for making protected requests like creating a server.

![auth](./screenshots/image-11.png)