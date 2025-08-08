# Setup and Maintenance Guide

## Required Software
* Node.js: (for React and WebRTC server)
* .NET: v9 (for .NET API)
* PostgreSQL
* Git
* Docker (only necessary for production)

## Optional conveniant software
* Visual Studio Code (for frontend and WebRTC server)
* Visual Studio (for .NET server and xUnit testing)
* PgAdmin (GUI for connecting to Postgres databases)

## Development Setup
1. First is to clone the repository to your local environment and change directory to d424-software-engineering-capstone

2. Second is to set up the database by making sure the appsettings.Development.json environment variables are directing towards your locally hosted postgres server and database.

3. Next you need to make sure the .NET API is set up to run. Simply run `dotnet restore` within `cd Tether2.0/Tether2.0`.

## Running Application
1. Frontend React:
* cd into TetherClient/tether_client
* run `npm install`
* run `npm start`

2. Backend .NET:
* cd into Tether2.0/Tether2.0
* run `dotnet restore`
* run `dotnet run`

3. WebRTC Server:
* cd into simple-peer-webrtc-server
* run `npm install`
* run `npm start`

## Production Setup
The only thing that really changes is making sure you're using the correct .env file variables and that SSL certificates are setup. This can easily be done by running the deploy.sh bash script within the EC2 instance.

1. Connecting to the EC2 instance
* The application is hosted on an AWS EC2 instance which means you need the SSH private key in order to access it. If you have it, you need to run a command like this: `ssh -i your-key.pem ubuntu@theEc2IpAddress`

2. SSL Certificates Setup:
* Because this is production, the application wont be using self-signed certificates anymore meaning an outside source will provide SSL certificates. This application uses Let's Encrypt along with the Certbox client.

3. Skip the Manual Setup:
A deploy.sh bash script actually sets up the EC2 instance automatically. Here is a list of things that it does:
* First it checks if the .env file exists, and it makes sure the proper variables exist before using them.

* After running the standard Linux `sudo apt update`, it installs both Docker and Docker Compose which are used to containerize and connect each of the servers that will be running.

* To set up SSL, it installs Certbot and checks if existing certificates can be found to be used. The certs should be located in `/etc/letsencrypt/live/tether-nm.com/`. It even configurs 
the EC2 instance to renew certs if they expire.

* The inbound rules for the firewall may need to be set manually in the security group of the EC2 instance.

* After that, docker-compose is used to build the images and run the containers. Everything should work from there!