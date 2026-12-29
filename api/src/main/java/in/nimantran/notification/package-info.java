/** Emails to the team and to customers. Each one is stored with the change that caused it, and tried again until it is sent. */
@org.springframework.modulith.ApplicationModule(allowedDependencies = {"shared", "access", "ordering", "enquiry"})
package in.nimantran.notification;
