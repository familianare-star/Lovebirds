import { Route, Switch } from 'wouter';
import { LandingPage } from '@/pages/LandingPage';
import { ActivitiesPage } from '@/features/activities/pages/ActivitiesPage';
import { ActivityDetailPage } from '@/features/activities/pages/ActivityDetailPage';
import { FavoritesPage } from '@/features/favorites/pages/FavoritesPage';
import { QuizPage } from '@/features/quiz/pages/QuizPage';
import { PackagesPage } from '@/features/packages/pages/PackagesPage';
import { MysteryPage } from '@/features/mystery/pages/MysteryPage';

export const AppRoutes = () => (
  <Switch>
    <Route path="/" component={LandingPage} />
    <Route path="/discover" component={ActivitiesPage} />
    <Route path="/activities/:id" component={ActivityDetailPage} />
    <Route path="/favorites" component={FavoritesPage} />
    <Route path="/quiz" component={QuizPage} />
    <Route path="/packages" component={PackagesPage} />
    <Route path="/mystery" component={MysteryPage} />
    <Route>Not found</Route>
  </Switch>
);
