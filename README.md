
# Logistics Management System

COMP 3500SEF - Software Engineering Group Project

## Project Overview

The Logistics Management System is a web-based application designed to help logistics companies manage delivery orders, drivers and dispatch operations through a centralized platform.

## System Features

### Dashboard
- View order and driver statistics.
- Monitor active and pending orders.
- Monitor available and on-duty drivers.
- Automatically refresh statistics every 10 seconds.

### Order Management
- Create new delivery orders.
- Search and view order details.
- Monitor order status.
- Delete eligible orders.

### Driver Management
- Add, edit, search and delete driver records.
- View driver availability and assigned orders.
- Assign drivers to pending orders.
- Validate vehicle payload capacity before assignment.
- Terminate deliveries with a reason and additional notes.

## Technologies Used

- HTML5
- CSS3
- JavaScript
- Node.js
- Express.js
- MongoDB Atlas
- Mongoose
- Dotenv

## Installation and Setup

### 1. Prerequisites

- Node.js and npm
- Internet connection
- MongoDB Atlas connection credentials

### 2. Clone the repository

git clone https://github.com/chanweiyui-sketch/3500GP.git
cd 3500GP
Alternatively, download and extract the repository as a ZIP file.

### 3. Install dependencies
npm install

### 4. Start the server
npm start

### 5. Open the application

Open the following URL in a web browser:

http://localhost:3000/HomePage.html

## Demonstration Login

- Username: admin
- Password: admin
The login page uses simulated client-side authentication for demonstration purposes.

## Project Structure

```text
3500GP/
├── models/
│   ├── Driver.js
│   └── Order.js
├── Web/
│   ├── HomePage.html
│   ├── Dashboard.html
│   ├── Orders.html
│   ├── Drivers.html
│   └── style.css
├── server.js
├── package.json
├── package-lock.json
├── README.md
└── .env

The `.env` file is created locally and should not be committed to GitHub.

## System Limitations

- The system uses simulated login authentication.
- GPS tracking is not implemented.
- Driving-hour monitoring is not implemented.
- The complete delivery lifecycle is not yet supported.

## Repository
https://github.com/chanweiyui-sketch/3500GP