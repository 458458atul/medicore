\# MediCore Architecture Diagram



+-------------------+       +-------------------+       +-------------------+

|   Next.js Web     | <---> |   Express API     | <---> |   PostgreSQL      |

|   (Port 3001)     |       |   (Port 5000)     |       |   (Port 5434)     |

+-------------------+       +-------------------+       +-------------------+

&#x20;                                    |

&#x20;                                    v

&#x20;                           +-------------------+

&#x20;                           |   Redis (Cache)   |

&#x20;                           |   (Port 6380)     |

&#x20;                           +-------------------+



\## Data Flow

1\. User interacts with Next.js frontend.

2\. Frontend sends requests to Express API.

3\. API validates JWT token and role (RBAC).

4\. API queries PostgreSQL via Prisma ORM.

5\. Audit logs are created for sensitive actions.

6\. FHIR endpoints allow data exchange with external systems.



\## Service Boundaries

\- \*\*Web:\*\* UI only.

\- \*\*API:\*\* Business logic, validation, auth.

\- \*\*DB:\*\* System of record.

\- \*\*Redis:\*\* Session/cache (optional).

