# Realistic test photos

Photo-realistic pictures used by `tests/e2e/test_app.py` (`test_real_world_photos`).

- They were made with an AI image generator. **No real person, home or address is shown.**
- Every name, address and phone number in them is made up. `555-01xx` numbers are reserved for fiction.
- The EXIF data was added on purpose so PostSafe has something to find: a phone model, a date and,
  for `doorstep.jpg` and `street.jpg`, GPS points in public parks (Golden Gate Park, Boston Common).

| File | What PostSafe must find |
|---|---|
| `doorstep.jpg` | GPS, a street address, a postcode, a phone number, the name under “SHIP TO:” |
| `street.jpg` | GPS, two street signs, the house number on the mailbox |
| `cafe.jpg` | one face (and only one), the phone number on the window |
| `park.jpg` | five faces, three of them small and far away |

If you change a detector and one of these results changes, check the new result by eye before you
update the test.
