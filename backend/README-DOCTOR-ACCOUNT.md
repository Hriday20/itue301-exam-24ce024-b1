# Creating a doctor login account for testing

The exam paper says the public register endpoint must always create a patient. Therefore it intentionally ignores any `role` sent by a client.

To create a doctor login, use a one-off trusted script or MongoDB Compass to insert a document into the `User` collection with:
- `name`, `email`, `phone`
- `password`: bcrypt hash, not plain text
- `role`: `doctor`

Generate a bcrypt hash locally from `backend`:
```bash
node --input-type=module -e "import bcrypt from 'bcryptjs'; console.log(await bcrypt.hash('ChangeThisPassword123!', 10))"
```
Use the printed hash in the User document. Do not use a real personal password.


## Link the login to the seeded doctor profile

The doctor dashboard is scoped to one Doctor document. The first doctor login links the User account to the seeded Doctor record by exact name, then stores `userId` on that Doctor document. Therefore the User `name` must exactly match one seeded doctor name, including the `Dr.` prefix (for example `Dr. Aisha Mehta`). Do not create a doctor login with a generic name such as `Doctor`.

After logging in, the doctor can see only appointments whose `doctorId` belongs to that linked profile. The API also checks ownership before allowing status or availability changes.
