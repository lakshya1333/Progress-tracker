import { Link } from "react-router-dom";
import Layout, { Problem } from "../components/Layout";

const NotFound = () => (
  <Layout>
    <Problem message="404: that page does not exist.">
      <Link to="/" className="text-emerald-500 underline">Return home</Link>
    </Problem>
  </Layout>
);

export default NotFound;
