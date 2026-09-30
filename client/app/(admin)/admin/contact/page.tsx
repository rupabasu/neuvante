import { ContactClient } from "@/components/admin/contact/ContactClient";
import { getAdminContactsAction } from "@/actions/contacts";

const ContactPage = async () => {
  const res = await getAdminContactsAction();
  const initialContacts = res.success && res.data ? res.data : [];

  return <ContactClient initialContacts={initialContacts} />;
};

export default ContactPage;