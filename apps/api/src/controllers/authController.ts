import { asyncHandler } from '../utils/asyncHandler';

export class AuthController {
  me = asyncHandler(async (req, res) => {
    if (!req.user) {
      return res.status(200).json({ authenticated: false });
    }
    res.json({ authenticated: true, user: req.user });
  });

  logout = asyncHandler(async (req, res) => {
    req.logout(err => {
      if (err) {
        throw err;
      }
      res.status(204).send();
    });
  });
}
