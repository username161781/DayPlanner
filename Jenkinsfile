// CI/CD DayPlanner: проверка типов → сборка образов → публикация → развёртывание в Kubernetes
pipeline {
    agent any

    environment {
        REGISTRY = "${env.DOCKER_REGISTRY ?: 'docker.io/your-login'}"
        TAG      = "${env.BUILD_NUMBER}"
        SERVICES = 'services/auth-service services/task-service services/diary-service api-gateway'
    }

    options {
        timeout(time: 15, unit: 'MINUTES')
        disableConcurrentBuilds()
    }

    stages {
        stage('Checkout') {
            steps { checkout scm }
        }

        stage('Install & Typecheck') {
            parallel {
                stage('auth-service')  { steps { dir('services/auth-service')  { sh 'npm ci || npm install'; sh 'npm run typecheck' } } }
                stage('task-service')  { steps { dir('services/task-service')  { sh 'npm ci || npm install'; sh 'npm run typecheck' } } }
                stage('diary-service') { steps { dir('services/diary-service') { sh 'npm ci || npm install'; sh 'npm run typecheck' } } }
                stage('api-gateway')   { steps { dir('api-gateway')            { sh 'npm ci || npm install'; sh 'npm run typecheck' } } }
            }
        }

        stage('Build images') {
            steps {
                sh '''
                  for path in $SERVICES web-client; do
                    name=$(basename $path)
                    docker build -t $REGISTRY/dayplanner-$name:$TAG -t $REGISTRY/dayplanner-$name:latest $path
                  done
                '''
            }
        }

        stage('Push images') {
            when { branch 'main' }
            steps {
                withCredentials([usernamePassword(credentialsId: 'docker-registry',
                                                  usernameVariable: 'REG_USER', passwordVariable: 'REG_PASS')]) {
                    sh '''
                      echo "$REG_PASS" | docker login -u "$REG_USER" --password-stdin
                      for path in $SERVICES web-client; do
                        name=$(basename $path)
                        docker push $REGISTRY/dayplanner-$name:$TAG
                        docker push $REGISTRY/dayplanner-$name:latest
                      done
                    '''
                }
            }
        }

        stage('Deploy to Kubernetes') {
            when { branch 'main' }
            steps {
                withCredentials([file(credentialsId: 'kubeconfig', variable: 'KUBECONFIG')]) {
                    sh '''
                      kubectl apply -f k8s/
                      for path in $SERVICES web-client; do
                        name=$(basename $path)
                        kubectl -n dayplanner set image deployment/$name $name=$REGISTRY/dayplanner-$name:$TAG
                        kubectl -n dayplanner rollout status deployment/$name --timeout=120s
                      done
                    '''
                }
            }
        }
    }

    post {
        success { echo "Сборка ${env.BUILD_NUMBER} развёрнута" }
        failure { echo 'Сборка упала — смотрите журнал стадии' }
    }
}
