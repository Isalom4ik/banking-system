Banking Transaction Management System

Project for the course “Information and Communication Technologies”
Topic: Transactions in the Banking System

Student: Islambek Karimov
Group: ISU(US)-24-1-a

Description
Banking Transaction Management System:
Java application — CRUD via the Repository pattern (PostgreSQL + MongoDB)
Web application — REST API + frontend in Node.jsjs/HTML/CSS/JS

Launch
Create the database: `psql -U postgres -f sql/init.sql`
Java: `cd java-app && mvn clean package && mvn exec:java`
Web: `cd web-app && npm install && npm start`